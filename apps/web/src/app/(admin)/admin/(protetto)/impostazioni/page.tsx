import { asc, desc, eq, sql } from 'drizzle-orm';
import {
  appSettings,
  emailLog,
  featureFlags,
  newsletterSubscriptions,
  userRoles,
  users,
} from '@celestyria/database/schema';
import { USER_ROLE_LABELS_IT } from '@celestyria/shared-types';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/site';
import { grantRole, toggleFlag, updateSetting } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminSettings() {
  const [flags, settings, staff, subscribers, emails] = await Promise.all([
    db.select().from(featureFlags).orderBy(asc(featureFlags.key)),
    db.select().from(appSettings).orderBy(asc(appSettings.key)),
    db
      .select({ email: users.email, displayName: users.displayName, role: userRoles.role })
      .from(userRoles)
      .innerJoin(users, eq(userRoles.userId, users.id))
      .orderBy(asc(users.email)),
    db.select({ count: sql<number>`count(*)::int` }).from(newsletterSubscriptions),
    db.select().from(emailLog).orderBy(desc(emailLog.createdAt)).limit(10),
  ]);

  const emailConfigured = Boolean(process.env.RESEND_API_KEY);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[0.5625rem] uppercase tracking-[0.28em] text-oro-scuro">Sistema</p>
        <h1 className="mt-1 font-titoli text-[2rem] text-bosco">Impostazioni</h1>
      </header>

      <section>
        <h2 className="font-titoli text-[1.4rem] text-bosco">Funzionalità</h2>
        <p className="mt-1 text-[0.8125rem] text-testo-soft">
          I flag disattivano le funzioni che dipendono da servizi esterni non ancora configurati.
        </p>
        <ul className="mt-3 divide-y divide-bosco/10 rounded-sm border border-bosco/10 bg-carta">
          {flags.map((flag) => (
            <li key={flag.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-mono text-[0.75rem] text-bosco">{flag.key}</p>
                <p className="text-[0.75rem] text-testo-muto">{flag.description ?? '—'}</p>
              </div>
              <form action={toggleFlag}>
                <input type="hidden" name="key" value={flag.key} />
                <button type="submit" className={`badge ${flag.enabled ? 'border-bosco/30' : 'border-errore/40 text-errore'}`}>
                  {flag.enabled ? 'attivo' : 'disattivo'}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-titoli text-[1.4rem] text-bosco">Valori pubblici</h2>
        <ul className="mt-3 space-y-2">
          {settings.map((setting) => (
            <li key={setting.key} className="rounded-sm border border-bosco/10 bg-carta p-4">
              <form action={updateSetting} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="key" value={setting.key} />
                <label className="block flex-1">
                  <span className="etichetta">
                    {setting.label ?? setting.key} {setting.isPublic ? '(pubblico)' : '(interno)'}
                  </span>
                  <input
                    name="value"
                    defaultValue={typeof setting.value === 'string' ? setting.value : JSON.stringify(setting.value)}
                    className="campo"
                  />
                </label>
                <button type="submit" className="bottone bottone-contorno !py-2.5 !text-[0.625rem]">
                  Salva
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-titoli text-[1.4rem] text-bosco">Staff e ruoli</h2>
        <ul className="mt-3 divide-y divide-bosco/10 rounded-sm border border-bosco/10 bg-carta text-[0.8125rem]">
          {staff.map((member) => (
            <li key={`${member.email}-${member.role}`} className="flex justify-between px-4 py-2.5">
              <span>
                {member.displayName} <span className="text-testo-muto">{member.email}</span>
              </span>
              <span className="text-oro-scuro">{USER_ROLE_LABELS_IT[member.role]}</span>
            </li>
          ))}
        </ul>
        <form action={grantRole} className="mt-3 flex flex-wrap items-end gap-3 rounded-sm border border-bosco/10 bg-carta p-4">
          <label className="block flex-1">
            <span className="etichetta">Email account registrato</span>
            <input name="email" type="email" required className="campo" />
          </label>
          <label className="block">
            <span className="etichetta">Ruolo</span>
            <select name="role" className="campo">
              <option value="preventivi">Preventivi</option>
              <option value="catalogo">Catalogo</option>
              <option value="marketing">Marketing</option>
              <option value="admin">Amministratore</option>
            </select>
          </label>
          <button type="submit" className="bottone bottone-primario !py-2.5 !text-[0.625rem]">
            Assegna ruolo
          </button>
        </form>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-sm border border-bosco/10 bg-carta p-5 text-[0.8125rem]">
          <p className="font-medium text-bosco">Newsletter</p>
          <p className="mt-1 text-testo-soft">{subscribers[0]?.count ?? 0} iscritti registrati.</p>
        </div>
        <div className="rounded-sm border border-bosco/10 bg-carta p-5 text-[0.8125rem]">
          <p className="font-medium text-bosco">Email transazionali</p>
          <p className="mt-1 text-testo-soft">
            {emailConfigured ? 'Provider configurato.' : 'Provider non configurato: le email restano in stato «disabled».'}
          </p>
        </div>
      </section>

      <section>
        <h2 className="font-titoli text-[1.4rem] text-bosco">Ultime email registrate</h2>
        {emails.length === 0 ? (
          <p className="mt-2 text-[0.8125rem] text-testo-muto">Nessuna email registrata.</p>
        ) : (
          <ul className="mt-3 divide-y divide-bosco/10 rounded-sm border border-bosco/10 bg-carta text-[0.75rem]">
            {emails.map((email) => (
              <li key={email.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                <span>
                  {email.template} → {email.toAddress}
                </span>
                <span className="text-testo-muto">
                  {email.status} · {formatDate(email.createdAt, 'it')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
