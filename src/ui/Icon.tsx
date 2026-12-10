import type { ReactNode } from 'react';

const ICONS: Record<string, ReactNode> = {
  rice: (
    <>
      <path d="M4 13h16c0 4.2-3.6 7-8 7s-8-2.8-8-7Z" fill="currentColor" opacity=".22" />
      <path d="M4 13h16c0 4.2-3.6 7-8 7s-8-2.8-8-7Z" />
      <path d="M9 9c0-1.6.9-3 1.7-4M12 9.5c0-1.8.9-3.4 1.9-4.3M15 9c0-1.3.7-2.6 1.3-3.3" />
    </>
  ),
  wood: (
    <>
      <ellipse cx="12" cy="7" rx="7" ry="3" fill="currentColor" opacity=".22" />
      <path d="M5 7c0 1.7 3.1 3 7 3s7-1.3 7-3" />
      <path d="M5 7v10c0 1.7 3.1 3 7 3s7-1.3 7-3V7" />
      <ellipse cx="12" cy="7" rx="3" ry="1.2" fill="currentColor" opacity=".5" />
      <path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />
    </>
  ),
  stone: (
    <>
      <path d="M4 18l3-8 5-4 6 3 2 9-8 3Z" fill="currentColor" opacity=".2" />
      <path d="M4 18l3-8 5-4 6 3 2 9-8 3Z" />
      <path d="M7 10l5 3 6-3M12 13v8" />
    </>
  ),
  coins: (
    <>
      <circle cx="12" cy="12" r="8.4" fill="currentColor" opacity=".18" />
      <circle cx="12" cy="12" r="8.4" />
      <rect x="10" y="10" width="4" height="4" rx=".6" fill="currentColor" opacity=".55" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="2.7" />
      <path d="M4 19c.5-3.2 2.4-5 5-5s4.5 1.8 5 5" />
      <circle cx="16.5" cy="9.5" r="2" />
      <path d="M15 19c.2-2.4 1.4-3.8 3.3-3.8 1.6 0 2.6 1.3 2.9 3.3" />
    </>
  ),
  prosperity: (
    <>
      <path d="M4 18V9l5 3V8l6 4V7l5 3v8Z" fill="currentColor" opacity=".2" />
      <path d="M4 18V9l5 3V8l6 4V7l5 3v8" />
      <path d="M3 20h18" />
    </>
  ),
  happiness: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M8.5 10h.01M15.5 10h.01" />
      <path d="M8.5 14.5c1 1.5 2.2 2.2 3.5 2.2s2.5-.7 3.5-2.2" />
    </>
  ),
  harmony: (
    <>
      <path d="M12 20c-4-2.3-7-5.1-7-8.5C5 8 7 6 9.5 6c1.2 0 2 .5 2.5 1.3C12.5 6.5 13.3 6 14.5 6 17 6 19 8 19 11.5c0 3.4-3 6.2-7 8.5Z" fill="currentColor" opacity=".18" />
      <path d="M12 20c-4-2.3-7-5.1-7-8.5C5 8 7 6 9.5 6c1.2 0 2 .5 2.5 1.3C12.5 6.5 13.3 6 14.5 6 17 6 19 8 19 11.5c0 3.4-3 6.2-7 8.5Z" />
    </>
  ),
  culture: (
    <>
      <path d="M12 3l2.4 5.2 5.6.7-4.1 3.9 1 5.6L12 15.7 7.1 18.4l1-5.6L4 8.9l5.6-.7Z" fill="currentColor" opacity=".2" />
      <path d="M12 3l2.4 5.2 5.6.7-4.1 3.9 1 5.6L12 15.7 7.1 18.4l1-5.6L4 8.9l5.6-.7Z" />
    </>
  ),
  military: (
    <>
      <path d="M12 3l7 2.5v6c0 4.5-3 7.6-7 9.5-4-1.9-7-5-7-9.5v-6Z" fill="currentColor" opacity=".16" />
      <path d="M12 3l7 2.5v6c0 4.5-3 7.6-7 9.5-4-1.9-7-5-7-9.5v-6Z" />
      <path d="M12 8v6M9.5 10.5 12 13l2.5-2.5" />
    </>
  ),
  crown: (
    <>
      <path d="M4 17l-1-8 5 3 4-6 4 6 5-3-1 8Z" fill="currentColor" opacity=".22" />
      <path d="M4 17l-1-8 5 3 4-6 4 6 5-3-1 8Z" />
      <path d="M4 20h16" />
    </>
  ),
  hammer: (
    <>
      <path d="M6 15l7-7 4 4-7 7Z" fill="currentColor" opacity=".2" />
      <path d="M6 15l7-7 4 4-7 7Z" />
      <path d="M12 5l3-3 5 5-3 3M4 21l4-4" />
    </>
  ),
  market: (
    <>
      <path d="M4 9h16l-1.5-5H5.5Z" fill="currentColor" opacity=".2" />
      <path d="M4 9h16l-1.5-5H5.5Z" />
      <path d="M5 9v11h14V9M9 20v-6h6v6" />
    </>
  ),
  city: (
    <>
      <path d="M4 20V10l4-2v12M8 20V6l5-3v17M13 20V11l6 3v6M3 20h18" />
      <path d="M10 7h1M10 10h1M10 13h1M16 15h1" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.5 7.5l2 1.2M17.5 15.3l2 1.2M4.5 16.5l2-1.2M17.5 8.7l2-1.2" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="M4.5 12.5 9.5 18 20 6.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.5V12l3.2 2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor" opacity=".2" />
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
    </>
  ),
  road: (
    <>
      <path d="M8 21 5 3M16 21l3-18" />
      <path d="M12 6v3M12 12v3M12 18v3" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  pause: <path d="M9 5v14M15 5v14" />,
  play: <path d="M7 4.5 19 12 7 19.5Z" fill="currentColor" />,
  music: (
    <>
      <path d="M9 18V6l10-2v12" />
      <ellipse cx="6.5" cy="18" rx="2.8" ry="2.2" fill="currentColor" opacity=".3" />
      <ellipse cx="16.5" cy="16" rx="2.8" ry="2.2" fill="currentColor" opacity=".3" />
      <ellipse cx="6.5" cy="18" rx="2.8" ry="2.2" />
      <ellipse cx="16.5" cy="16" rx="2.8" ry="2.2" />
    </>
  ),
  sfx: (
    <>
      <path d="M4 10v4h3l4 3V7L7 10Z" fill="currentColor" opacity=".25" />
      <path d="M4 10v4h3l4 3V7L7 10Z" />
      <path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  ambience: (
    <>
      <path d="M4 15c3-4 5 4 8 0s5 3 8-1" />
      <path d="M4 9c3-4 5 4 8 0s5 3 8-1" />
      <circle cx="18.5" cy="5" r="1.6" fill="currentColor" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 11v5.5M12 8h.01" />
    </>
  ),
  warning: (
    <>
      <path d="M12 3.5 21 19.5H3Z" fill="currentColor" opacity=".2" />
      <path d="M12 3.5 21 19.5H3Z" />
      <path d="M12 9v4.5M12 16.5h.01" />
    </>
  ),
  chevronUp: <path d="M5 15l7-7 7 7" />,
  chevronDown: <path d="M5 9l7 7 7-7" />,
  spark: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" fill="currentColor" opacity=".25" />
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" />
    </>
  ),
  arrowRight: <path d="M4 12h15M13 6l6 6-6 6" />,
  aid: (
    <>
      <path d="M12 20s-7-4.2-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.8-7 9-7 9Z" />
      <path d="M12 8v6M9 11h6" />
    </>
  ),
  season: (
    <>
      <path d="M12 21c0-5 0-9 0-13" />
      <path d="M12 12C8 12 5 9 5 5c4 0 7 3 7 7ZM12 15c4 0 7-3 7-7-4 0-7 3-7 7Z" fill="currentColor" opacity=".25" />
      <path d="M12 12C8 12 5 9 5 5c4 0 7 3 7 7ZM12 15c4 0 7-3 7-7-4 0-7 3-7 7Z" />
    </>
  ),
  map: (
    <>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z" fill="currentColor" opacity=".16" />
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14" />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={`icon ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name] ?? ICONS.spark}
    </svg>
  );
}

export const RESOURCE_ICONS: Record<string, string> = {
  rice: 'rice',
  wood: 'wood',
  stone: 'stone',
  coins: 'coins',
};

export const GAUGE_ICONS: Record<string, string> = {
  prosperity: 'prosperity',
  happiness: 'happiness',
  harmony: 'harmony',
  culture: 'culture',
  military: 'military',
};
