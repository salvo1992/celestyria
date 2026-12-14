import * as accountExport from '@/server/api/account-export';
import * as authLogin from '@/server/api/auth-login';
import * as authLogout from '@/server/api/auth-logout';
import * as authRegister from '@/server/api/auth-register';
import * as authSession from '@/server/api/auth-session';
import * as bookings from '@/server/api/bookings';
import * as capabilities from '@/server/api/capabilities';
import * as consent from '@/server/api/consent';
import * as contact from '@/server/api/contact';
import * as favorites from '@/server/api/favorites';
import * as health from '@/server/api/health';
import * as informations from '@/server/api/informations';
import * as newsletter from '@/server/api/newsletter';
import * as products from '@/server/api/products';
import * as quotes from '@/server/api/quotes';
import * as quotesPdf from '@/server/api/quotes-pdf';
import * as uploads from '@/server/api/uploads';
import * as wishlist from '@/server/api/wishlist';

/**
 * Single entry point for the public API.
 *
 * The Vercel Hobby plan allows 12 serverless functions per deployment, so the
 * API keeps one function and sends each call to the right handler below. The
 * handlers live in src/server/api and keep the same code they had as routes.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type Handler = (
  request: Request,
  context: { params: Promise<Record<string, string>> },
) => Promise<Response>;

type Route = {
  /** Returns the path params when the request matches, or null. */
  match: (segments: string[]) => Record<string, string> | null;
  module: Partial<Record<Method, unknown>>;
};

const routes: Route[] = [
  { match: (p) => (p.length === 1 && p[0] === 'health' ? {} : null), module: health },
  { match: (p) => (p.length === 1 && p[0] === 'capabilities' ? {} : null), module: capabilities },
  { match: (p) => (p.length === 1 && p[0] === 'products' ? {} : null), module: products },
  { match: (p) => (p.length === 1 && p[0] === 'contact' ? {} : null), module: contact },
  { match: (p) => (p.length === 1 && p[0] === 'consent' ? {} : null), module: consent },
  { match: (p) => (p.length === 1 && p[0] === 'favorites' ? {} : null), module: favorites },
  { match: (p) => (p.length === 1 && p[0] === 'newsletter' ? {} : null), module: newsletter },
  { match: (p) => (p.length === 1 && p[0] === 'quotes' ? {} : null), module: quotes },
  { match: (p) => (p.length === 1 && p[0] === 'bookings' ? {} : null), module: bookings },
  { match: (p) => (p.length === 1 && p[0] === 'informations' ? {} : null), module: informations },
  { match: (p) => (p.length === 1 && p[0] === 'wishlist' ? {} : null), module: wishlist },
  { match: (p) => (p.length === 1 && p[0] === 'uploads' ? {} : null), module: uploads },
  { match: (p) => (p.length === 2 && p[0] === 'auth' && p[1] === 'login' ? {} : null), module: authLogin },
  { match: (p) => (p.length === 2 && p[0] === 'auth' && p[1] === 'logout' ? {} : null), module: authLogout },
  { match: (p) => (p.length === 2 && p[0] === 'auth' && p[1] === 'register' ? {} : null), module: authRegister },
  { match: (p) => (p.length === 2 && p[0] === 'auth' && p[1] === 'session' ? {} : null), module: authSession },
  { match: (p) => (p.length === 2 && p[0] === 'account' && p[1] === 'export' ? {} : null), module: accountExport },
  {
    match: (p) =>
      p.length === 3 && p[0] === 'quotes' && p[2] === 'pdf' ? { id: p[1] ?? '' } : null,
    module: quotesPdf,
  },
];

async function dispatch(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await context.params;

  for (const route of routes) {
    const params = route.match(path);
    if (!params) continue;

    const method = request.method.toUpperCase() as Method;
    const handler = route.module[method];
    if (!handler) {
      return Response.json(
        { error: 'method_not_allowed' },
        { status: 405, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return (handler as Handler)(request, { params: Promise.resolve(params) });
  }

  return Response.json(
    { error: 'not_found' },
    { status: 404, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return dispatch(request, context);
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return dispatch(request, context);
}

export async function PUT(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return dispatch(request, context);
}

export async function PATCH(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return dispatch(request, context);
}

export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return dispatch(request, context);
}
