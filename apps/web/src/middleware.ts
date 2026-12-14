import { NextResponse, type NextRequest } from 'next/server';

/**
 * Locale routing: Italian lives at the root (unprefixed), English under /en.
 * Unprefixed paths are rewritten to the /it route, so URLs stay clean while
 * the App Router resolves a single [locale] tree.
 */

const PUBLIC_FILE = /\.(?:svg|png|jpg|jpeg|webp|avif|ico|txt|xml|json|webmanifest|js|css|woff2?|stl|glb|pdf)$/i;

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/en') ||
    pathname.startsWith('/it') ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/sw.js' ||

    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/it${pathname === '/' ? '' : pathname}`;
  url.search = search;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
