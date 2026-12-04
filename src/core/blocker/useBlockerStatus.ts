import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { addStatusListener, getStatus, type BlockerStatus } from './nativeBlocker';

/**
 * Live blocker status: read on mount, whenever the app comes back to the front (the owner may have just changed a
 * permission in Settings) and whenever native reports a session change. `null` until the first read.
 */
export function useBlockerStatus(): { status: BlockerStatus | null; refresh: () => Promise<void> } {
  const [status, setStatus] = useState<BlockerStatus | null>(null);

  const refresh = useCallback(async () => {
    setStatus(await getStatus());
  }, []);

  useEffect(() => {
    let live = true;
    const read = () => {
      void getStatus().then((s) => {
        if (live) setStatus(s);
      });
    };
    read();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    const native = addStatusListener((s) => {
      if (live) setStatus(s);
    });
    return () => {
      live = false;
      app.remove();
      native.remove();
    };
  }, []);

  return { status, refresh };
}
