import type { Cost, ResourceId } from '../game/core/types';
import { RESOURCE_ORDER } from '../game/config/balance';
import { formatNumber, type Lang } from '../game/i18n';
import { Icon, RESOURCE_ICONS } from './Icon';

export function CostChips({
  cost,
  missing,
  lang,
  compact = false,
}: {
  cost: Cost;
  missing?: Cost;
  lang: Lang;
  compact?: boolean;
}) {
  const resources = RESOURCE_ORDER.filter((r) => (cost[r] ?? 0) > 0);
  if (!resources.length) return <span className="cost-free">—</span>;
  return (
    <div className={`cost-chips ${compact ? 'compact' : ''}`}>
      {resources.map((r: ResourceId) => {
        const lack = missing?.[r] ?? 0;
        return (
          <span key={r} className={`cost-chip ${lack > 0 ? 'lack' : ''}`} title={lack > 0 ? `-${lack}` : undefined}>
            <Icon name={RESOURCE_ICONS[r]} size={compact ? 12 : 14} />
            <span>{formatNumber(lack > 0 ? lack : (cost[r] ?? 0), lang)}</span>
          </span>
        );
      })}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  tone = 'jade',
  thin = false,
}: {
  value: number;
  max: number;
  tone?: 'jade' | 'gold' | 'red' | 'blue' | 'violet';
  thin?: boolean;
}) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={`progress ${thin ? 'thin' : ''} tone-${tone}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(max)}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function LevelPill({ level, max }: { level: number; max?: number }) {
  return (
    <span className="level-pill">
      Lv {level}
      {max !== undefined && <em>/{max}</em>}
    </span>
  );
}

export function SectionTitle({ icon, children }: { icon?: string; children: React.ReactNode }) {
  return (
    <h4 className="section-title">
      {icon && <Icon name={icon} size={15} />}
      {children}
    </h4>
  );
}
