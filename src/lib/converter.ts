import { CodecError } from "./codec";
import type {
  ConvertRequest,
  ConvertResponse,
  ConvertResult,
} from "./convert.worker";

type Pending = {
  resolve: (result: ConvertResult) => void;
  reject: (error: Error) => void;
};

const pending = new Map<number, Pending>();
let worker: Worker | undefined;
let nextId = 0;

function createWorker() {
  const created = new Worker(new URL("./convert.worker.ts", import.meta.url));
  created.onmessage = ({ data }: MessageEvent<ConvertResponse>) => {
    const request = pending.get(data.id);
    pending.delete(data.id);
    const downloadFailed =
      "error" in data ? !!data.codec : data.result.missing.length > 0;
    // A failed import stays failed, so start afresh for the next attempt
    if (downloadFailed) {
      created.terminate();
      worker = undefined;
    }
    if (!("error" in data)) request?.resolve(data.result);
    else if (data.codec) request?.reject(new CodecError(data.codec));
    else request?.reject(new Error(data.error));
  };
  created.onerror = () => {
    // A worker stopped while still loading can report an error afterwards, when
    // the pending request belongs to its replacement
    if (worker !== created) return;
    pending.forEach(({ reject }) => reject(new Error("Conversion failed")));
    pending.clear();
    created.terminate();
    worker = undefined;
  };
  return created;
}

/** Abandon whatever is being converted, freeing the CPU immediately. */
export function stopConverting() {
  worker?.terminate();
  worker = undefined;
  pending.forEach(({ reject }) => reject(new Error("Conversion stopped")));
  pending.clear();
}

export function convert(request: Omit<ConvertRequest, "id">) {
  worker ??= createWorker();
  const id = nextId++;
  return new Promise<ConvertResult>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ ...request, id });
  });
}
