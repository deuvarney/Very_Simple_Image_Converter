import { useRef, useState } from "react";
import { convert } from "@/lib/converter";
import {
  ALL_FORMATS,
  DEFAULT_SETTINGS,
  type Format,
  type Settings,
} from "@/lib/formats";
import { uniqueName } from "@/lib/names";

export interface Output {
  blob: Blob;
  url: string;
}

export interface Conversion {
  id: string;
  name: string;
  file: File;
  width?: number;
  height?: number;
  /** Missing while the image is being converted */
  outputs?: Partial<Record<Format, Output>>;
}

const revoke = (conversion: Conversion) =>
  Object.values(conversion.outputs ?? {}).forEach(({ url }) =>
    URL.revokeObjectURL(url),
  );

export function useConversions(onError: (filename: string) => void) {
  const [conversions, setConversions] = useState<Conversion[]>([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const latestSettings = useRef(DEFAULT_SETTINGS);
  const takenNames = useRef(new Set<string>());
  // Which request is current for each image, so stale results are dropped
  const requests = useRef(new Map<string, number>());

  async function run({ id, name, file }: Conversion) {
    const request = (requests.current.get(id) ?? 0) + 1;
    requests.current.set(id, request);
    const isStale = () => requests.current.get(id) !== request;

    try {
      const result = await convert({ file, settings: latestSettings.current });
      if (isStale()) return;
      const outputs: Conversion["outputs"] = {};
      for (const format of ALL_FORMATS) {
        const blob = result.outputs[format];
        if (blob) outputs[format] = { blob, url: URL.createObjectURL(blob) };
      }
      const { width, height } = result;
      setConversions((all) =>
        all.map((item) =>
          item.id === id ? { ...item, width, height, outputs } : item,
        ),
      );
    } catch {
      if (isStale()) return;
      requests.current.delete(id);
      takenNames.current.delete(name);
      setConversions((all) => all.filter((item) => item.id !== id));
      onError(file.name);
    }
  }

  function add(id: string, file: File) {
    const name = uniqueName(file.name, takenNames.current);
    const conversion = { id, name, file };
    setConversions((all) => [...all, conversion]);
    run(conversion);
  }

  function remove(conversion: Conversion) {
    requests.current.delete(conversion.id);
    takenNames.current.delete(conversion.name);
    revoke(conversion);
    setConversions((all) => all.filter((item) => item.id !== conversion.id));
  }

  function changeSettings(changes: Partial<Settings>) {
    const next = { ...latestSettings.current, ...changes };
    latestSettings.current = next;
    setSettings(next);
    conversions.forEach(revoke);
    setConversions((all) =>
      all.map(({ id, name, file }) => ({ id, name, file })),
    );
    conversions.forEach(run);
  }

  return { conversions, settings, add, remove, changeSettings };
}
