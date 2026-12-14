import { execSync } from 'node:child_process';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const versionCode = JSON.parse(readFileSync('version.json', 'utf8')) as { versionCode: string };

function gitCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}

/** Serve the local APK builds from downloads/ with the Android MIME type, so they can be downloaded from the dev server. */
function apkDownloads(): Plugin {
  return {
    name: 'apk-downloads',
    configureServer(server) {
      server.middlewares.use('/downloads', (req, res, next) => {
        const name = (req.url ?? '').split('?')[0].replace(/^\//, '');
        if (!/^[\w.-]+\.apk$/.test(name)) {
          next();
          return;
        }
        const file = resolve(process.cwd(), 'downloads', name);
        let size: number;
        try {
          size = statSync(file).size;
        } catch {
          next();
          return;
        }
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
        res.setHeader('Content-Length', String(size));
        res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), apkDownloads()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_VERSION_CODE__: JSON.stringify(String(versionCode.versionCode)),
    __APP_COMMIT__: JSON.stringify(gitCommit()),
  },
  server: {
    host: '0.0.0.0',
    port: 3003,
    strictPort: true,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2200,
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    reporters: ['default'],
  },
});
