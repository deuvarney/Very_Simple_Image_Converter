import { beforeEach, expect, it, vi } from "vitest";
import { convert, stopConverting } from "./converter";
import { DEFAULT_SETTINGS } from "./formats";

const workers: FakeWorker[] = [];

class FakeWorker {
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor() {
    workers.push(this);
  }
}

beforeEach(() => vi.stubGlobal("Worker", FakeWorker));

const request = { file: new Blob(), settings: DEFAULT_SETTINGS };

// A worker stopped while its script is loading can still report an error
it("ignores an error from a worker that has been replaced", async () => {
  const abandoned = convert(request).catch(() => {});
  stopConverting();
  await abandoned;

  const current = convert(request);
  workers[0].onerror!();
  const [{ id }] = workers[1].postMessage.mock.calls[0];
  workers[1].onmessage!({ data: { id, result: { missing: [] } } });

  await expect(current).resolves.toEqual({ missing: [] });
  expect(workers[1].terminate).not.toHaveBeenCalled();
});
