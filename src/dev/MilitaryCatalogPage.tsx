import {
  MILITARY_GROUP_LABELS,
  MILITARY_STATUS,
  MILITARY_UNITS,
  militaryUnitsByGroup,
} from '../game/rendering/militaryCatalog';

/**
 * Dev-only military catalogue (`?dev=military`).
 *
 * The 14 units are reserved for Phase 2: no binding, no recruitment, no combat,
 * and the city never requests these files. This page is the only place that
 * loads them, one group at a time.
 */

export function MilitaryCatalogPage() {
  const groups = militaryUnitsByGroup();
  return (
    <div className="dev-page">
      <header className="dev-header">
        <h1>Unità militari — PACK 06</h1>
        <p>
          {MILITARY_UNITS.length} unità riservate alla Fase 2 ({MILITARY_STATUS}). Nessun binding, nessun preload nella
          città: questa pagina è l&apos;unico posto che carica i file. Nessun reclutamento, nessun combattimento.
        </p>
      </header>

      <p className="dev-note">
        {groups.length} gruppi: {groups.map((g) => MILITARY_GROUP_LABELS[g.group]).join(' · ')}. Fanteria 112×112,
        unità montate 144×112, densità 2.
      </p>

      {groups.map((group) => (
        <section key={group.group} className="mil-group">
          <h2>
            {group.label} <span className="mil-count">{group.units.length}</span>
          </h2>
          <div className="mil-grid">
            {group.units.map((unit) => (
              <figure key={unit.id} className="mil-cell">
                <div className="mil-stage">
                  <img src={unit.file} alt={unit.name} style={{ width: (unit.canvas[0] / unit.density) * 1.6 }} />
                </div>
                <figcaption>
                  <strong>{unit.name}</strong>
                  <span>{unit.id}</span>
                  <span>
                    {unit.canvas[0]}×{unit.canvas[1]} · {unit.mounted ? 'montata' : 'a piedi'}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
