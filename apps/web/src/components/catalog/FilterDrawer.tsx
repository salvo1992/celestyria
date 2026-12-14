'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

/**
 * Mobile filter drawer. The form inside is a plain GET form rendered by the
 * server, so every filter combination has a shareable URL and the catalogue
 * also works without JavaScript. The drawer only carries the shell: focus,
 * scroll lock and an accessible close.
 */
export function FilterDrawer({
  activeCount,
  labels,
  children,
}: {
  activeCount: number;
  labels: { open: string; title: string; close: string; active: string };
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const focusable = panel?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    focusable?.[0]?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab' || !focusable || focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-3 rounded-sm border border-bosco/20 bg-carta px-4 py-3 text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-bosco"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal size={15} aria-hidden="true" />
          {labels.open}
          {activeCount > 0 ? (
            <span className="badge badge-oro">
              {activeCount} {labels.active}
            </span>
          ) : null}
        </span>
        <span aria-hidden="true">+</span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-[92] flex items-end justify-center bg-notte/55 backdrop-blur-sm sm:items-center">
          <div
            id={panelId}
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={labels.title}
            className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-lg bg-avorio shadow-alta sm:rounded-sm"
          >
            <div className="flex items-center justify-between border-b border-bosco/10 px-5 py-4">
              <p className="font-titoli text-[1.25rem] text-bosco">
                {labels.title}
                {activeCount > 0 ? (
                  <span className="badge badge-oro ml-2">
                    {activeCount} {labels.active}
                  </span>
                ) : null}
              </p>
              <button
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="flex h-10 w-10 items-center justify-center rounded-full text-bosco hover:bg-lilla-chiaro/50"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
