import { CodecError, type Codec } from "./codec";
import { convert, stopConverting } from "./converter";
import type { ConvertResult } from "./convert.worker";
import {
  ALL_FORMATS,
  DEFAULT_SETTINGS,
  type Format,
  type Settings,
} from "./formats";
import { uniqueName } from "./names";
import { parseSettings, SETTINGS_KEY } from "./settings";
import { isSvg, rasterizeSvg } from "./svg";

export interface Output {
  blob: Blob;
  url: string;
}

export interface Conversion {
  id: string;
  name: string;
  file: File;
  status: "queued" | "converting" | "done" | "cancelled" | "failed";
  /** Set when failed because a codec could not be downloaded */
  codec?: Codec;
  /** Formats skipped because their codec could not be downloaded */
  missing?: Format[];
  overTarget?: Format[];
  animation?: ConvertResult["animation"];
  /** Part of the batch that is running now, for the progress count */
  inBatch: boolean;
  width?: number;
  height?: number;
  outputs?: Partial<Record<Format, Output>>;
  /** The settings the outputs were made with */
  applied?: Settings;
}

export interface State {
  conversions: Conversion[];
  /** Used by every conversion that starts from now on */
  settings: Settings;
  /** Chosen during a batch, to apply to everything once it finishes */
  deferred: Settings | null;
  /** Chosen during a batch, waiting for the user to say what to do */
  proposed: Settings | null;
}

export type Choice =
  /** Stop the batch and convert every image again */
  | "restart"
  /** Finish the batch, then convert every image again */
  | "after"
  /** Only images that have not started, and any added later */
  | "waiting"
  /** Forget the change */
  | "keep";

export const isUnfinished = ({ status }: Conversion) =>
  status === "queued" || status === "converting";

const revoke = ({ outputs }: Conversion) =>
  Object.values(outputs ?? {}).forEach(({ url }) => URL.revokeObjectURL(url));

/** The list of images and the queue that converts them one at a time. */
export class ConversionStore {
  private onError: (filename: string) => void = () => {};

  private state: State = {
    conversions: [],
    settings: DEFAULT_SETTINGS,
    deferred: null,
    proposed: null,
  };
  private listeners = new Set<() => void>();
  private storage?: Pick<Storage, "getItem" | "setItem">;
  private takenNames = new Set<string>();
  /** Identifies the conversion in progress, so a stopped one is ignored */
  private active: { id: string } | null = null;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.state;

  setErrorHandler = (handler: (filename: string) => void) => {
    this.onError = handler;
  };

  /** Restore the settings saved here, and save later choices. */
  remember = (storage: () => Pick<Storage, "getItem" | "setItem">) => {
    try {
      const restored = parseSettings(storage().getItem(SETTINGS_KEY));
      this.storage = storage();
      this.update({ settings: restored });
    } catch {
      // Storage is blocked: carry on without it
    }
  };

  add = (id: string, file: File) => {
    const name = uniqueName(file.name, this.takenNames);
    const idle = !this.state.conversions.some(isUnfinished);
    this.update({
      conversions: [
        // A new batch starts its count from zero
        ...this.state.conversions.map((item) =>
          idle ? { ...item, inBatch: false } : item,
        ),
        { id, name, file, status: "queued", inBatch: true },
      ],
    });
    this.pump();
  };

  remove = (id: string) => {
    const removed = this.find(id);
    if (!removed) return;
    this.takenNames.delete(removed.name);
    revoke(removed);
    this.update({
      conversions: this.state.conversions.filter((item) => item.id !== id),
    });
    if (this.active?.id === id) this.stopActive();
    this.pump();
  };

  clear = () => {
    this.stopActive();
    this.state.conversions.forEach(revoke);
    this.takenNames.clear();
    this.update({ conversions: [], deferred: null, proposed: null });
  };

  /** Stop converting. Images that already have results keep them. */
  cancel = () => {
    this.stopActive();
    this.update({
      deferred: null,
      conversions: this.state.conversions.map((item) =>
        isUnfinished(item)
          ? { ...item, status: item.outputs ? "done" : "cancelled" }
          : item,
      ),
    });
  };

  retry = (id: string) => {
    this.patch(id, { status: "queued", inBatch: true, codec: undefined });
    this.pump();
  };

  /** Try again everything that was waiting for a download. */
  retryDownloads = () => {
    this.state.conversions
      .filter((item) => item.codec || item.missing?.length)
      .forEach((item) => this.retry(item.id));
  };

  changeSettings = (changes: Partial<Settings>) => {
    const { proposed, deferred, settings, conversions } = this.state;
    const next = { ...(proposed ?? deferred ?? settings), ...changes };
    // With a single image there is no batch worth asking about
    if (conversions.filter(isUnfinished).length > 1) {
      this.update({ proposed: next });
    } else {
      this.reconvert(next);
    }
  };

  resolve = (choice: Choice) => {
    const next = this.state.proposed;
    if (!next) return;
    this.update({ proposed: null });

    if (choice === "restart") {
      this.stopActive();
      this.reconvert(next);
    } else if (choice === "waiting") {
      this.update({ settings: next, deferred: null });
    } else if (choice === "after") {
      // The batch may have finished while the question was open
      if (this.state.conversions.some(isUnfinished)) {
        this.update({ deferred: next });
      } else {
        this.reconvert(next);
      }
    }
  };

  dropDeferred = () => this.update({ deferred: null });

  /** Queue every image again with new settings, discarding old results. */
  private reconvert(settings: Settings) {
    this.stopActive();
    this.state.conversions.forEach(revoke);
    this.update({
      settings,
      deferred: null,
      conversions: this.state.conversions.map(({ id, name, file }) => ({
        id,
        name,
        file,
        status: "queued",
        inBatch: true,
      })),
    });
    this.pump();
  }

  private stopActive() {
    if (!this.active) return;
    this.active = null;
    stopConverting();
  }

  private async pump() {
    if (this.active) return;
    const next = this.state.conversions.find(
      (item) => item.status === "queued",
    );
    if (!next) return this.applyDeferred();

    const job = { id: next.id };
    this.active = job;
    this.patch(next.id, { status: "converting" });
    const { settings } = this.state;

    try {
      const file = isSvg(next.file)
        ? await rasterizeSvg(next.file, settings.maxSide)
        : next.file;
      // Cancelled while the SVG was being drawn
      if (this.active !== job) return;
      const result = await convert({ file, settings });
      if (this.active !== job) return;
      const outputs: Conversion["outputs"] = {};
      for (const format of ALL_FORMATS) {
        const blob = result.outputs[format];
        if (blob) outputs[format] = { blob, url: URL.createObjectURL(blob) };
      }
      const previous = this.find(next.id);
      if (previous) revoke(previous);
      const { width, height, missing, overTarget, animation } = result;
      this.patch(next.id, {
        status: "done",
        width,
        height,
        outputs,
        missing,
        overTarget,
        animation,
        applied: settings,
      });
    } catch (error) {
      if (this.active !== job) return;
      // The image stays in the list, so it can be retried or removed
      const codec = error instanceof CodecError ? error.codec : undefined;
      this.patch(next.id, { status: "failed", codec });
      if (!codec) this.onError(next.file.name);
    }

    this.active = null;
    this.pump();
  }

  /** Once the batch is done, redo it with the settings chosen during it. */
  private applyDeferred() {
    const { deferred, conversions } = this.state;
    if (!deferred) return;
    // Old results stay downloadable until each new one is ready
    this.update({
      settings: deferred,
      deferred: null,
      conversions: conversions.map((item) => ({
        ...item,
        status: "queued",
        inBatch: true,
      })),
    });
    this.pump();
  }

  private find(id: string) {
    return this.state.conversions.find((item) => item.id === id);
  }

  private patch(id: string, changes: Partial<Conversion>) {
    this.update({
      conversions: this.state.conversions.map((item) =>
        item.id === id ? { ...item, ...changes } : item,
      ),
    });
  }

  private update(changes: Partial<State>) {
    const previous = this.state;
    this.state = { ...this.state, ...changes };
    // A choice deferred to the end of a batch is still the user's choice
    const chosen = this.state.deferred ?? this.state.settings;
    if (chosen !== (previous.deferred ?? previous.settings)) {
      try {
        this.storage?.setItem(SETTINGS_KEY, JSON.stringify(chosen));
      } catch {}
    }
    this.listeners.forEach((listener) => listener());
  }
}
