import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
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

export default defineConfig({
  base: './',
  plugins: [react()],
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
