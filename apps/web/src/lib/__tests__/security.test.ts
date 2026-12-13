import { afterEach, describe, expect, it } from 'vitest';
import { isSameOrigin } from '../security';

function request(origin: string | null, host = 'localhost:3004', extra: Record<string, string> = {}) {
  const headers = new Headers({ host, ...extra });
  if (origin) headers.set('origin', origin);
  return new Request('http://localhost:3004/api/v1/test', { method: 'POST', headers });
}

afterEach(() => {
  delete process.env.APP_URL;
  delete process.env.ALLOWED_ORIGINS;
});

describe('isSameOrigin', () => {
  it('accepts a request without Origin (same-origin form post)', () => {
    expect(isSameOrigin(request(null))).toBe(true);
  });

  it('accepts the request host', () => {
    expect(isSameOrigin(request('http://localhost:3004'))).toBe(true);
  });

  it('accepts https on the same host behind a TLS proxy', () => {
    expect(isSameOrigin(request('https://localhost:3004'))).toBe(true);
  });

  it('rejects another site', () => {
    expect(isSameOrigin(request('https://evil.example'))).toBe(false);
  });

  it('accepts an explicitly allowed origin', () => {
    process.env.ALLOWED_ORIGINS = 'https://preview.example';
    expect(isSameOrigin(request('https://preview.example'))).toBe(true);
  });

  it('accepts the configured APP_URL', () => {
    process.env.APP_URL = 'https://atelier.example';
    expect(isSameOrigin(request('https://atelier.example'))).toBe(true);
  });

  it('rejects a malformed origin', () => {
    expect(isSameOrigin(request('not-a-url'))).toBe(false);
  });
});
