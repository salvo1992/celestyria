import type { MetadataRoute } from 'next';

/** PWA manifest — installable from Safari on iOS and from Chrome on Android. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CELESTYRIA — Cera delle Meraviglie',
    short_name: 'CELESTYRIA',
    description:
      'Atelier di candele artigianali, artistiche e personalizzate. Collezioni floreali, laboratorio 3D, bomboniere e regali su misura.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#FAF5E9',
    theme_color: '#203D32',
    lang: 'it',
    dir: 'ltr',
    categories: ['shopping', 'lifestyle', 'design'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/brand/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Crea la tua candela', url: '/crea-la-tua-candela' },
      { name: 'Catalogo', url: '/catalogo' },
      { name: 'Preferiti', url: '/preferiti' },
    ],
  };
}
