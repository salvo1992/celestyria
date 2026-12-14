'use client';

import { useEffect, useState } from 'react';

export interface Capabilities {
  uploads: boolean;
  email: boolean;
}

/**
 * Reads the public capability flags once. Until the answer arrives, uploads are
 * treated as unavailable: the worst case is a disabled input, never a file that
 * is accepted and then rejected with a 503.
 */
export function useCapabilities(): Capabilities {
  const [capabilities, setCapabilities] = useState<Capabilities>({ uploads: false, email: false });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/capabilities', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: Capabilities | null) => {
        if (!cancelled && payload) {
          setCapabilities({ uploads: Boolean(payload.uploads), email: Boolean(payload.email) });
        }
      })
      .catch(() => {
        /* keep the safe default */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return capabilities;
}
