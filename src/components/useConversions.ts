import { useRef, useState } from "react";
import { convert } from "@/lib/converter";
import { ALL_FORMATS, type Format } from "@/lib/formats";
import { uniqueName } from "@/lib/names";

export interface Output {
  blob: Blob;
  url: string;
}

export interface Conversion {
  id: string;
  name: string;
  originalSize: number;
  width?: number;
  height?: number;
  outputs?: Partial<Record<Format, Output>>;
}

const revoke = (conversion: Conversion) =>
  Object.values(conversion.outputs ?? {}).forEach(({ url }) =>
    URL.revokeObjectURL(url),
  );

export function useConversions(onError: (filename: string) => void) {
  const [conversions, setConversions] = useState<Conversion[]>([]);
  const takenNames = useRef(new Set<string>());
  const removed = useRef(new Set<string>());

  async function add(id: string, file: File) {
    const name = uniqueName(file.name, takenNames.current);
    setConversions((all) => [...all, { id, name, originalSize: file.size }]);
    try {
      const result = await convert({ file, formats: ALL_FORMATS });
      if (removed.current.has(id)) return;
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
      takenNames.current.delete(name);
      setConversions((all) => all.filter((item) => item.id !== id));
      onError(file.name);
    }
  }

  function remove(conversion: Conversion) {
    removed.current.add(conversion.id);
    takenNames.current.delete(conversion.name);
    revoke(conversion);
    setConversions((all) => all.filter((item) => item.id !== conversion.id));
  }

  return { conversions, add, remove };
}
