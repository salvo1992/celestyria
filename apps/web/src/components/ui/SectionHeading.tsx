import type { ReactNode } from 'react';

export function SectionHeading({
  kicker,
  title,
  body,
  align = 'left',
  action,
  tone = 'scuro',
}: {
  kicker?: string;
  title: string;
  body?: string;
  align?: 'left' | 'center';
  action?: ReactNode;
  tone?: 'scuro' | 'chiaro';
}) {
  const titleColor = tone === 'chiaro' ? 'text-avorio' : 'text-bosco';
  const bodyColor = tone === 'chiaro' ? 'text-avorio/75' : 'text-testo-soft';
  const kickerColor = tone === 'chiaro' ? 'text-oro' : 'text-oro-scuro';

  return (
    <div
      className={`flex flex-col gap-6 ${
        align === 'center'
          ? 'mx-auto max-w-stretto items-center text-center'
          : 'md:flex-row md:items-end md:justify-between'
      }`}
    >
      <div className={align === 'center' ? 'max-w-stretto' : 'max-w-editoriale'}>
        {kicker ? (
          <p
            className={`mb-3 flex items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.3em] ${kickerColor} ${
              align === 'center' ? 'justify-center' : ''
            }`}
          >
            <span className="block h-px w-8 bg-oro/70" aria-hidden="true" />
            {kicker}
          </p>
        ) : null}
        <h2 className={`font-titoli text-[1.9rem] leading-[1.1] sm:text-[2.4rem] lg:text-[2.85rem] ${titleColor}`}>
          {title}
        </h2>
        {body ? <p className={`mt-4 max-w-[52ch] text-[0.975rem] leading-[1.8] ${bodyColor}`}>{body}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
