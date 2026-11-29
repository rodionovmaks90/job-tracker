import { toIsoDate } from './date';

describe('toIsoDate', () => {
  it('pads month and day', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('uses the local date, not UTC', () => {
    // 23:30 local on Nov 28. In UTC this can already be Nov 29.
    expect(toIsoDate(new Date(2026, 10, 28, 23, 30))).toBe('2026-11-28');
  });
});
