import { asc } from 'drizzle-orm';
import { cmsSections } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { updateCmsSection } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminContent() {
  const rows = await db.select().from(cmsSections).orderBy(asc(cmsSections.pageKey), asc(cmsSections.position));

  return (
    <div>
      <header>
        <p className="text-[0.5625rem] uppercase tracking-[0.28em] text-oro-scuro">CMS</p>
        <h1 className="mt-1 font-titoli text-[2rem] text-bosco">Homepage e contenuti</h1>
        <p className="mt-1 text-[0.8125rem] text-testo-soft">
          Ogni sezione ha testo italiano e inglese. Le modifiche sono pubblicate dopo la rivalidazione della home.
        </p>
      </header>

      <div className="mt-6 space-y-4">
        {rows.map((section) => (
          <details key={section.id} className="rounded-sm border border-bosco/10 bg-carta">
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-5 py-3">
              <span className="font-titoli text-[1.1rem] text-bosco">{section.titleIt}</span>
              <span className="text-[0.625rem] uppercase tracking-[0.16em] text-testo-muto">
                {section.pageKey} · {section.key} · {section.visible ? 'visibile' : 'nascosta'}
              </span>
            </summary>
            <form action={updateCmsSection} className="space-y-3 border-t border-bosco/10 px-5 py-4">
              <input type="hidden" name="sectionId" value={section.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="etichetta">Kicker IT</span>
                  <input name="kickerIt" defaultValue={section.kickerIt ?? ''} maxLength={120} className="campo" />
                </label>
                <label className="block">
                  <span className="etichetta">Kicker EN</span>
                  <input name="kickerEn" defaultValue={section.kickerEn ?? ''} maxLength={120} className="campo" />
                </label>
                <label className="block">
                  <span className="etichetta">Titolo IT</span>
                  <input name="titleIt" defaultValue={section.titleIt ?? ''} maxLength={200} className="campo" />
                </label>
                <label className="block">
                  <span className="etichetta">Titolo EN</span>
                  <input name="titleEn" defaultValue={section.titleEn ?? ''} maxLength={200} className="campo" />
                </label>
                <label className="block">
                  <span className="etichetta">Testo IT</span>
                  <textarea name="bodyIt" defaultValue={section.bodyIt ?? ''} rows={3} maxLength={2000} className="campo" />
                </label>
                <label className="block">
                  <span className="etichetta">Testo EN</span>
                  <textarea name="bodyEn" defaultValue={section.bodyEn ?? ''} rows={3} maxLength={2000} className="campo" />
                </label>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <label className="block flex-1">
                  <span className="etichetta">Link CTA</span>
                  <input name="ctaHref" defaultValue={section.ctaHref ?? ''} maxLength={200} className="campo" />
                </label>
                <label className="flex items-center gap-2 pb-2 text-[0.8125rem]">
                  <input type="checkbox" name="visible" defaultChecked={section.visible} className="h-4 w-4 accent-[#203D32]" />
                  Visibile
                </label>
                <button type="submit" className="bottone bottone-primario !py-2.5 !text-[0.6875rem]">
                  Salva sezione
                </button>
              </div>
            </form>
          </details>
        ))}
      </div>
    </div>
  );
}
