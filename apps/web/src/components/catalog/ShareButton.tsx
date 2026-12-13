'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

export function ShareButton({
  label,
  copiedLabel,
  title,
}: {
  label: string;
  copiedLabel: string;
  title: string;
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* user cancelled: fall back to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-label={copied ? copiedLabel : label}
      className="inline-flex h-11 items-center gap-2 rounded-full border border-bosco/15 bg-carta/90 px-4 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-bosco transition-colors hover:border-oro/60 hover:text-oro-scuro"
    >
      {copied ? <Check size={14} aria-hidden="true" /> : <Share2 size={14} aria-hidden="true" />}
      <span className="hidden sm:inline">{copied ? copiedLabel : label}</span>
    </button>
  );
}
