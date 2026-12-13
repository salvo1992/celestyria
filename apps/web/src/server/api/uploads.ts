import { projectAttachments } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { clientKey, hashIp, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';
import { saveUpload, storageMode } from '@/lib/uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Private upload endpoint. Files are stored outside the web root, in
 * quarantine, with a verified signature. External object storage is used when
 * STORAGE_* variables are configured; until then a clear 503 is returned.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'upload'), 20, 3600);
  if (!limit.allowed) return jsonError('Troppi caricamenti. Riprova più tardi.', 429);

  if (storageMode() === 's3') {
    return jsonError(
      'Archiviazione esterna non ancora attiva. Configura STORAGE_ENDPOINT e STORAGE_BUCKET per abilitare i caricamenti.',
      503,
    );
  }

  const user = await getSessionUser();
  // Private project files require an account: ownership can then be enforced on
  // download. Guests can still submit a request without attachments.
  if (!user) {
    return jsonError('Accedi al tuo account per caricare file privati. Puoi inviare la richiesta anche senza allegati.', 401);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return jsonError('Nessun file ricevuto.', 400);

  const saved = await saveUpload(file);
  if (!saved.ok) return jsonError(saved.error, 422);

  const [row] = await db
    .insert(projectAttachments)
    .values({
      userId: user?.id ?? null,
      originalName: file.name.slice(0, 240),
      storageKey: saved.stored.storageKey,
      mimeType: saved.stored.mime,
      sizeBytes: saved.stored.size,
      checksum: saved.stored.checksum,
      status: 'quarantena',
      scanNote: 'In attesa di verifica manuale: nessuna scansione automatica configurata.',
    })
    .returning({ id: projectAttachments.id });

  if (!row) return jsonError('Salvataggio non riuscito.', 500);

  return jsonOk({
    ok: true,
    id: row.id,
    name: file.name,
    size: saved.stored.size,
    quarantine: true,
    ipHash: hashIp(request).slice(0, 12),
  });
}
