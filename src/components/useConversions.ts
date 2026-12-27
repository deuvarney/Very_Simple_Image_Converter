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
  }, [store]);

  return { ...state, store };
}
