# Deploy

## Produzione consigliata

- **Hosting**: Vercel (Next.js 15) o qualsiasi host Node 20+.
- **Database**: Neon PostgreSQL 15+ (o PostgreSQL gestito equivalente).
- **Storage**: Cloudflare R2 o S3 compatibile per gli allegati.
- **Email**: Resend.
- **Dominio**: HTTPS obbligatorio.

## Variabili d'ambiente

Vedi `.env.example`. Minimo per avviare:

```
DATABASE_URL=postgres://…
DATABASE_DIRECT_URL=postgres://…      # migrazioni
APP_URL=https://tuo-dominio
AUTH_SECRET=<32 byte casuali base64url>
SESSION_COOKIE_SECURE=true
ADMIN_EMAIL=…
ADMIN_PASSWORD=…                       # solo per il primo seed
ALLOWED_ORIGINS=                       # solo se c'è un proxy con host diverso
```

Opzionali, attivano servizi esterni: `RESEND_API_KEY`, `EMAIL_FROM`,
`STORAGE_*`, `VAPID_*`.

## Passi

```bash
pnpm install --frozen-lockfile
pnpm --filter @celestyria/database build
pnpm db:migrate
pnpm db:seed          # una volta: contenuti demo + primo admin
pnpm build
pnpm start
```

Su Vercel: importa il repository, imposta le variabili, usa
`pnpm --filter @celestyria/web build` come build command. Le migrazioni vanno
eseguite una volta da locale o da una job dedicata con `DATABASE_DIRECT_URL`.

## Controlli dopo il deploy

1. `GET /api/v1/health` → `200`, `database: reachable`.
2. Login staff, dashboard, una richiesta di prova.
3. Invio di un preventivo di prova e download del PDF.
4. `robots.txt` e sitemap raggiungibili; `/admin` e `/account` non indicizzati.
5. Cookie `Secure` e `HttpOnly` presenti; nessun errore in console.

## Cosa non è stato fatto qui

Deploy, APK/AAB e IPA sono **BLOCKED**: mancano account, credenziali e strumenti
(Android SDK, Xcode). Vedi `PROJECT_STATUS.md`. Nessun deploy è stato simulato.

## Backup

- Backup automatico del database gestito (Neon: point-in-time restore).
- Copia settimanale degli allegati su storage separato.
- Prova di ripristino documentata prima del lancio.
