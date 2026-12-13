/**
 * Server Actions validate the Origin header against the Host header. Behind a
 * TLS-terminating proxy (preview, staging) those differ, so the extra hosts are
 * listed explicitly. Never use a wildcard.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The database package is a workspace package outside apps/web. Without an
 * explicit tracing root, Next collects only its package.json and leaves
 * dist/*.js out, so the deployed function cannot import it and every route
 * returns 500.
 */
const monorepoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const extraOrigins = (process.env.ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)
  .map((value) => {
    try {
      return new URL(value).host;
    } catch {
      return '';
    }
  })
  .filter(Boolean);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3004', '127.0.0.1:3004', ...extraOrigins],
    },
  },
  poweredByHeader: false,
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: {
    '/**/*': [
      '../../packages/database/dist/**/*',
      '../../packages/database/package.json',
    ],
  },
  transpilePackages: [
    '@celestyria/database',
    '@celestyria/design-tokens',
    '@celestyria/i18n',
    '@celestyria/shared-types',
    '@celestyria/validation',
  ],
  // PGlite and postgres must stay real Node modules: bundling breaks their
  // filesystem and socket access. They are direct dependencies of apps/web so
  // the deployment traces them into the function bundle.
  serverExternalPackages: ['@electric-sql/pglite', 'postgres'],
  eslint: {
    ignoreDuringBuilds: false,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 420, 640, 750, 828, 1080, 1200, 1600, 1920, 2400],
    imageSizes: [48, 64, 96, 128, 256, 384, 512],
  },
  webpack: (config, { isServer }) => {
    // The embedded PostgreSQL engine (and the postgres driver) must run as real
    // Node modules: bundling breaks their filesystem access.
    if (isServer) {
      const externals = Array.isArray(config.externals) ? config.externals : [config.externals].filter(Boolean);
      externals.push('@electric-sql/pglite', 'postgres');
      config.externals = externals;
    }
    return config;
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
      {
        source: '/media/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/brand/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
      },
    ];
  },
};

export default nextConfig;
