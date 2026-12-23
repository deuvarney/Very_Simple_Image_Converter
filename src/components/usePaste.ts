import { useEffect, useEffectEvent } from "react";

/** Receive images pasted with Ctrl+V or Cmd+V. */
export function usePaste(onFile: (file: File) => void) {
  const receive = useEffectEvent(onFile);

  useEffect(() => {
    function handle(event: ClipboardEvent) {
      const files = Array.from(event.clipboardData?.files ?? []);
      if (!files.length) return;
      event.preventDefault();
      files.forEach((file) => receive(file));
    }
    window.addEventListener("paste", handle);
    return () => window.removeEventListener("paste", handle);
  }, []);
}
