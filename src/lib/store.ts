import { useSyncExternalStore } from "react";

export interface Store<S extends object> {
  get(): S;
  set(next: Partial<S>): void;
  subscribe(listener: () => void): () => void;
  initial: S;
}

/* A few lines of state that lives outside React. Listeners hear only real changes. */
export function createStore<S extends object>(initial: S): Store<S> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    initial,
    get: () => state,
    set(next) {
      if ((Object.keys(next) as (keyof S)[]).every((k) => Object.is(state[k], next[k]))) return;
      state = { ...state, ...next };
      for (const l of listeners) l();
    },
    subscribe(l) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    }
  };
}

/* Read one value. The component renders again only when that value changes. */
export function useStore<S extends object, T>({ get, subscribe, initial }: Store<S>, pick: (s: S) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => pick(get()),
    () => pick(initial)
  );
}
