import { useEffect, useEffectEvent } from "react";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH;

/** Register the service worker and report when a new version is ready. */
export function useServiceWorker(onUpdate: (apply: () => void) => void) {
  const announce = useEffectEvent((worker: ServiceWorker) => {
    onUpdate(() => {
      navigator.serviceWorker.addEventListener("controllerchange", () =>
        window.location.reload(),
      );
      worker.postMessage("skip-waiting");
    });
  });

  useEffect(() => {
    // There is no service worker file in development
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register(`${BASE}/sw.js`).then((registration) => {
      const watch = (worker: ServiceWorker | null) => {
        if (!worker) return;
        const check = () => {
          // It is only an update if an older version is already active; on a
          // first visit there is none
          const { active } = registration;
          if (worker.state === "installed" && active && active !== worker)
            announce(worker);
        };
        check();
        worker.addEventListener("statechange", check);
      };
      watch(registration.waiting);
      registration.addEventListener("updatefound", () =>
        watch(registration.installing),
      );
    });
  }, []);
}

interface LaunchParams {
  files: readonly FileSystemFileHandle[];
}

declare global {
  interface Window {
    launchQueue?: {
      setConsumer(consumer: (params: LaunchParams) => void): void;
    };
  }
}

/** Receive files opened with the installed app ("Open with" in the OS). */
export function useLaunchFiles(onFile: (file: File) => void) {
  const receive = useEffectEvent(onFile);

  useEffect(() => {
    window.launchQueue?.setConsumer(async ({ files }) => {
      for (const handle of files) receive(await handle.getFile());
    });
  }, []);
}
