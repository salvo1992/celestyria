'use client';

import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { readFavorites, subscribeFavorites, toggleFavorite } from '@/lib/favorites-client';

export function FavoriteButton({
  productId,
  labelAdd,
  labelRemove,
  compact = false,
}: {
  productId: string;
  labelAdd: string;
  labelRemove: string;
  compact?: boolean;
}) {
  const [active, setActive] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setActive(readFavorites().includes(productId));
    return subscribeFavorites((ids) => setActive(ids.includes(productId)));
  }, [productId]);

  const toggle = async () => {
    const next = toggleFavorite(productId);
    setActive(next);
    // Best effort sync for signed-in users; guest favourites stay local.
    try {
      await fetch('/api/v1/favorites', {
        method: next ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
    } catch {
      /* offline: local state is the source of truth for guests */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={mounted ? active : undefined}
      aria-label={active ? labelRemove : labelAdd}
      title={active ? labelRemove : labelAdd}
      className={`inline-flex items-center justify-center rounded-full border border-bosco/15 bg-carta/90 text-bosco backdrop-blur transition-all duration-300 hover:border-oro/60 hover:text-oro-scuro ${
        compact ? 'h-9 w-9' : 'h-11 w-11'
      } ${active ? 'text-oro-scuro' : ''}`}
    >
      <Heart size={compact ? 15 : 17} aria-hidden="true" fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}
