import { describe, expect, it } from 'vitest';
import {
  configurationSchema,
  contactSchema,
  productFilterSchema,
  quoteRequestSchema,
  registerSchema,
} from '@celestyria/validation';

const baseConfiguration = { shape: 'sfera', usage: 'regalo' as const, quantity: 2 };

describe('configurationSchema', () => {
  it('accepts a minimal valid configuration', () => {
    expect(configurationSchema.safeParse(baseConfiguration).success).toBe(true);
  });

  it('rejects a colour that is not #RRGGBB', () => {
    const result = configurationSchema.safeParse({ ...baseConfiguration, waxColors: ['rosso'] });
    expect(result.success).toBe(false);
  });

  it('rejects a quantity above 500', () => {
    expect(configurationSchema.safeParse({ ...baseConfiguration, quantity: 501 }).success).toBe(false);
  });

  it('rejects an unknown usage', () => {
    expect(configurationSchema.safeParse({ ...baseConfiguration, usage: 'spazio' }).success).toBe(false);
  });
});

describe('quoteRequestSchema', () => {
  const valid = {
    projectTitle: 'Candela per un matrimonio',
    customerName: 'Giulia',
    customerEmail: 'giulia@example.com',
    configuration: baseConfiguration,
    privacy: true as const,
    submissionKey: '3f1b8a54-4a2f-4f4e-9a3f-2f0f1f2f3f4f',
  };

  it('accepts a valid request', () => {
    expect(quoteRequestSchema.safeParse(valid).success).toBe(true);
  });

  it('requires privacy consent', () => {
    expect(quoteRequestSchema.safeParse({ ...valid, privacy: false }).success).toBe(false);
  });

  it('rejects a malformed email', () => {
    expect(quoteRequestSchema.safeParse({ ...valid, customerEmail: 'giulia@' }).success).toBe(false);
  });

  it('rejects a non-uuid submission key', () => {
    expect(quoteRequestSchema.safeParse({ ...valid, submissionKey: 'abc' }).success).toBe(false);
  });
});

describe('registerSchema', () => {
  const valid = {
    displayName: 'Giulia',
    email: 'giulia@example.com',
    password: 'Cera-Meraviglia-2026',
    privacy: true,
  };

  it('accepts a valid account', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a short password', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'corta' }).success).toBe(false);
  });

  it('requires privacy consent', () => {
    expect(registerSchema.safeParse({ ...valid, privacy: false }).success).toBe(false);
  });
});

describe('productFilterSchema', () => {
  it('applies pagination defaults', () => {
    const parsed = productFilterSchema.parse({});
    expect(parsed.pagina).toBe(1);
    expect(parsed.perPagina).toBe(12);
    expect(parsed.ordina).toBe('novita');
  });

  it('caps the page size', () => {
    expect(productFilterSchema.safeParse({ perPagina: 100 }).success).toBe(false);
  });
});

describe('contactSchema', () => {
  it('rejects a message that is too short', () => {
    expect(
      contactSchema.safeParse({
        name: 'Giulia',
        email: 'giulia@example.com',
        subject: 'Informazioni',
        message: 'ciao',
        privacy: true,
      }).success,
    ).toBe(false);
  });
});
