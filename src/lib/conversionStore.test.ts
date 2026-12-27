import { beforeEach, describe, expect, it, vi } from "vitest";
import { CodecError } from "./codec";
import { ConversionStore, type Conversion } from "./conversionStore";
import { convert, stopConverting } from "./converter";
import type { ConvertResult } from "./convert.worker";
import type { Format } from "./formats";

vi.mock("./converter", () => ({ convert: vi.fn(), stopConverting: vi.fn() }));

/** Conversions the store has started, each finished by hand. */
let jobs: {
  formats: Format[];
  finish: (missing?: Format[]) => Promise<void>;
  fail: (error: Error) => Promise<void>;
}[];
let store: ConversionStore;

const settle = () => new Promise((resolve) => setTimeout(resolve));
const items = () => store.getSnapshot().conversions;
const statuses = () => items().map((item) => item.status);
const formatsOf = (item: Conversion) => Object.keys(item.outputs ?? {});
const add = (...names: string[]) =>
  names.forEach((name) => store.add(name, new File(["x"], `${name}.png`)));

beforeEach(() => {
  jobs = [];
  vi.mocked(stopConverting).mockClear();
  vi.mocked(convert).mockImplementation(
    ({ settings }) =>
      new Promise<ConvertResult>((resolve, reject) => {
        jobs.push({
          formats: settings.formats,
          finish: async (missing = []) => {
            const outputs = Object.fromEntries(
              settings.formats
                .filter((format) => !missing.includes(format))
                .map((format) => [format, new Blob(["y"])]),
            );
            resolve({ width: 1, height: 1, outputs, missing, overTarget: [] });
            await settle();
          },
          fail: async (error) => {
            reject(error);
            await settle();
          },
        });
      }),
  );
  store = new ConversionStore();
});

/** Finish every conversion, including ones queued along the way. */
async function drain() {
  for (let i = 0; i < jobs.length; i++) await jobs[i].finish();
}

describe("queue", () => {
  it("converts one image at a time, in order", async () => {
    add("a", "b");
    expect(statuses()).toEqual(["converting", "queued"]);
    await jobs[0].finish();
    expect(statuses()).toEqual(["done", "converting"]);
  });

  it("gives files with the same name different names", () => {
    store.add("1", new File(["x"], "same.png"));
    store.add("2", new File(["x"], "same.jpg"));
    expect(items().map((item) => item.name)).toEqual(["same", "same (2)"]);
  });

  it("stops and moves on when the current image is removed", () => {
    add("a", "b");
    store.remove("a");
    expect(stopConverting).toHaveBeenCalled();
    expect(statuses()).toEqual(["converting"]);
  });

  it("keeps finished results when the batch is cancelled", async () => {
    add("a", "b");
    await jobs[0].finish();
    store.cancel();
    expect(statuses()).toEqual(["done", "cancelled"]);
  });
});

describe("changing settings during a batch", () => {
  beforeEach(() => {
    add("a", "b", "c");
    store.changeSettings({ formats: ["png"] });
  });

  it("asks first, and keeps converting meanwhile", () => {
    expect(store.getSnapshot().proposed?.formats).toEqual(["png"]);
    expect(stopConverting).not.toHaveBeenCalled();
  });

  it("can restart", async () => {
    store.resolve("restart");
    expect(stopConverting).toHaveBeenCalled();
    // The abandoned job's result is ignored
    for (let i = 0; i < jobs.length; i++) await jobs[i].finish();
    expect(items().map(formatsOf)).toEqual([["png"], ["png"], ["png"]]);
  });

  it("can apply to waiting images only", async () => {
    store.resolve("waiting");
    await drain();
    expect(items().map(formatsOf)).toEqual([
      ["webp", "png", "jpeg"],
      ["png"],
      ["png"],
    ]);
  });

  it("can finish the batch and then redo it", async () => {
    store.resolve("after");
    await jobs[0].finish();
    expect(jobs[1].formats).toEqual(["webp", "png", "jpeg"]);
    await drain();
    expect(jobs).toHaveLength(6);
    expect(items().map(formatsOf)).toEqual([["png"], ["png"], ["png"]]);
  });

  it("can keep the current settings", () => {
    store.resolve("keep");
    expect(store.getSnapshot()).toMatchObject({
      proposed: null,
      deferred: null,
      settings: { formats: ["webp", "png", "jpeg"] },
    });
  });
});

describe("failures", () => {
  it("keeps an unreadable image listed and reports it", async () => {
    const onError = vi.fn();
    store.setErrorHandler(onError);
    add("a");
    await jobs[0].fail(new Error("broken"));
    expect(statuses()).toEqual(["failed"]);
    expect(onError).toHaveBeenCalledWith("a.png");
  });

  it("retries only what was waiting for a download", async () => {
    add("a", "b", "c");
    await jobs[0].fail(new CodecError("heic"));
    await jobs[1].finish(["webp"]);
    await jobs[2].finish();
    expect(items()[0]).toMatchObject({ status: "failed", codec: "heic" });

    store.retryDownloads();
    expect(statuses()).toEqual(["converting", "queued", "done"]);
  });
});

describe("remembering settings", () => {
  const saved = new Map<string, string>();
  const storage = () => ({
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  });

  it("restores the last choice", () => {
    store.remember(storage);
    store.changeSettings({ quality: 30 });

    const next = new ConversionStore();
    next.remember(storage);
    expect(next.getSnapshot().settings.quality).toBe(30);
  });

  it("carries on when storage is blocked", () => {
    store.remember(() => {
      throw new Error("blocked");
    });
    store.changeSettings({ quality: 30 });
    expect(store.getSnapshot().settings.quality).toBe(30);
  });
});
