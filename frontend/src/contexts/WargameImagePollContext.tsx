'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';

const MAX_ACTIVE_POLLS = 2;

interface WargameImagePollContextValue {
  acquirePoll: () => Promise<void>;
  releasePoll: () => void;
}

const WargameImagePollContext = createContext<WargameImagePollContextValue | null>(null);

export function WargameImagePollProvider({ children }: { children: ReactNode }) {
  const activeCountRef = useRef(0);
  const waitQueueRef = useRef<Array<() => void>>([]);

  const releasePoll = useCallback(() => {
    activeCountRef.current = Math.max(0, activeCountRef.current - 1);
    const next = waitQueueRef.current.shift();
    if (next) {
      activeCountRef.current += 1;
      next();
    }
  }, []);

  const acquirePoll = useCallback(async (): Promise<void> => {
    if (activeCountRef.current < MAX_ACTIVE_POLLS) {
      activeCountRef.current += 1;
      return;
    }

    await new Promise<void>((resolve) => {
      waitQueueRef.current.push(resolve);
    });
  }, []);

  const value = useMemo(
    () => ({
      acquirePoll,
      releasePoll,
    }),
    [acquirePoll, releasePoll]
  );

  return (
    <WargameImagePollContext.Provider value={value}>
      {children}
    </WargameImagePollContext.Provider>
  );
}

// Without a provider polls are unthrottled. The fallback must be a stable
// object: consumers list these functions as effect dependencies, and fresh
// ones on every render re-run the effect in an endless render/fetch loop.
const UNTHROTTLED: WargameImagePollContextValue = {
  acquirePoll: async () => undefined,
  releasePoll: () => undefined,
};

export function useWargameImagePollSlot(): WargameImagePollContextValue {
  return useContext(WargameImagePollContext) ?? UNTHROTTLED;
}