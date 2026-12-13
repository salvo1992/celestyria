import { getCatalogue, getProductsByIds } from '@/lib/content';
import { productFilterSchema } from '@celestyria/validation';
import { jsonError, jsonOk } from '@/lib/security';
import { isLocale } from '@celestyria/i18n';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public catalogue API — used by the favourites page and the mobile shell. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ids = url.searchParams.get('ids');
  const localeParam = url.searchParams.get('locale');
  const locale = isLocale(localeParam) ? localeParam : 'it';

  if (ids) {
    const list = ids.split(',').filter(Boolean).slice(0, 36);
    if (list.some((id) => !/^[0-9a-f-]{36}$/i.test(id))) return jsonError('Identificativi non validi.', 400);
    const items = await getProductsByIds(list);
    return jsonOk({ items });
  }

  const parsed = productFilterSchema.safeParse(Object.fromEntries(url.searchParams.entries()));
  if (!parsed.success) return jsonError('Filtri non validi.', 422, { issues: parsed.error.flatten().fieldErrors });
  const result = await getCatalogue(parsed.data, locale);
  return jsonOk(result);
}
