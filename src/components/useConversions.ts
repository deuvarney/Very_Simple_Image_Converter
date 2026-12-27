import {
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
} from "react";
import { ConversionStore } from "@/lib/conversionStore";

export function useConversions(onError: (filename: string) => void) {
  const [store] = useState(() => new ConversionStore());
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  const report = useEffectEvent(onError);

  useEffect(() => {
    store.setErrorHandler((filename) => report(filename));
    // After the first render, which has to match the exported HTML
    store.remember(() => window.localStorage);
  }, [store]);

  return { ...state, store };
}
