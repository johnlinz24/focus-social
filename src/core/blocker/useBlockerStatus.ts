import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { addStatusListener, getStatus, type BlockerStatus } from './nativeBlocker';

/**
 * Live blocker status: read on mount, whenever the app comes back to the front (the owner may have just changed a
 * permission in Settings) and whenever native reports a session change. `null` until the first read.
 */
/** Status plus the wall-clock time it was read, to estimate the native clock between reads. */
export type LiveBlockerStatus = BlockerStatus & { readAtWallMs: number };

const stamp = (s: BlockerStatus): LiveBlockerStatus => ({ ...s, readAtWallMs: Date.now() });

export function useBlockerStatus(): { status: LiveBlockerStatus | null; refresh: () => Promise<void> } {
  const [status, setStatus] = useState<LiveBlockerStatus | null>(null);

  const refresh = useCallback(async () => {
    setStatus(stamp(await getStatus()));
  }, []);

  useEffect(() => {
    let live = true;
    const read = () => {
      void getStatus().then((s) => {
        if (live) setStatus(stamp(s));
      });
    };
    read();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    const native = addStatusListener((s) => {
      if (live) setStatus(stamp(s));
    });
    return () => {
      live = false;
      app.remove();
      native.remove();
    };
  }, []);

  return { status, refresh };
}
