import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False while React is still matching the exported HTML. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
