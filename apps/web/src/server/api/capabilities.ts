import { jsonOk } from '@/lib/security';
import { publicCapabilities } from '@/lib/capabilities';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public, non-sensitive capability flags used by the forms before they render. */
export async function GET() {
  return jsonOk(publicCapabilities());
}
