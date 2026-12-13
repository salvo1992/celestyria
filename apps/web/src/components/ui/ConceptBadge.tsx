import { Sparkles } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import { getDictionary } from '@celestyria/i18n';

/** Visible AI label required by chapter 04 for every generated image. */
export function ConceptBadge({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const t = getDictionary(locale);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-oro/50 bg-[#FFFCF4]/95 px-2.5 py-1 text-[0.5625rem] font-semibold uppercase text-oro-scuro backdrop-blur ${
        compact ? '' : 'tracking-[0.16em]'
      }`}
      title={t.common.conceptLong}
    >
      <Sparkles size={11} aria-hidden="true" />
      {t.common.conceptShort}
    </span>
  );
}
