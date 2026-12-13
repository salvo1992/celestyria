import { describe, expect, it } from 'vitest';
import { QUOTE_STATUS_TRANSITIONS, type QuoteStatus } from '@celestyria/shared-types';

const statuses = Object.keys(QUOTE_STATUS_TRANSITIONS) as QuoteStatus[];

describe('quote status machine', () => {
  it('never allows a transition to the same status', () => {
    for (const status of statuses) {
      expect(QUOTE_STATUS_TRANSITIONS[status]).not.toContain(status);
    }
  });

  it('only points to known statuses', () => {
    for (const status of statuses) {
      for (const next of QUOTE_STATUS_TRANSITIONS[status]) {
        expect(statuses).toContain(next);
      }
    }
  });

  it('lets a new request move forward', () => {
    expect(QUOTE_STATUS_TRANSITIONS.nuova).toContain('in_valutazione');
  });

  it('keeps archived as a final state', () => {
    expect(QUOTE_STATUS_TRANSITIONS.archiviato).toEqual([]);
  });

  it('reaches every status from the initial one', () => {
    const seen = new Set<QuoteStatus>(['nuova']);
    const queue: QuoteStatus[] = ['nuova'];
    while (queue.length > 0) {
      const current = queue.shift() as QuoteStatus;
      for (const next of QUOTE_STATUS_TRANSITIONS[current]) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    expect([...seen].sort()).toEqual([...statuses].sort());
  });
});
