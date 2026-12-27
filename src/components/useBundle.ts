import { useEffect, useState } from "react";
import type { Bundle } from "@/i18n/bundle";
import { loadBundle } from "@/i18n/load";
import type { Language } from "@/lib/languages";

/**
 * The strings for the wanted language. The previous ones stay on screen while
 * they download; `ready` is false until then.
 */
export function useBundle(wanted: Language, initial: Bundle) {
  const [bundle, setBundle] = useState(initial);
  const [failed, setFailed] = useState<Language>();

  useEffect(() => {
    if (wanted === bundle.language) return;
    let stale = false;
    loadBundle(wanted).then(
      (next) => {
        if (!stale) setBundle(next);
      },
      () => {
        if (!stale) setFailed(wanted);
      },
    );
    return () => {
      stale = true;
    };
  }, [wanted, bundle.language]);

  return { bundle, ready: bundle.language === wanted || failed === wanted };
}
