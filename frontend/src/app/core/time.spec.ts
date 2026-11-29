import { TIME_OPTIONS, formatMinutes } from './time';

describe('formatMinutes', () => {
  it('labels zero as not planned', () => {
    expect(formatMinutes(0)).toBe('Not planned');
  });

  it('formats minutes only', () => {
    expect(formatMinutes(30)).toBe('30 min');
  });

  it('formats whole hours', () => {
    expect(formatMinutes(60)).toBe('1 hr');
    expect(formatMinutes(120)).toBe('2 hr');
  });

  it('formats hours and minutes', () => {
    expect(formatMinutes(90)).toBe('1 hr 30 min');
  });
});

describe('TIME_OPTIONS', () => {
  it('runs from 0 to 720 in 30-minute steps', () => {
    expect(TIME_OPTIONS.length).toBe(25);
    expect(TIME_OPTIONS[0].value).toBe(0);
    expect(TIME_OPTIONS[TIME_OPTIONS.length - 1].value).toBe(720);
  });

  it('only offers multiples of 30, which the backend requires', () => {
    expect(TIME_OPTIONS.every((o) => o.value % 30 === 0)).toBe(true);
  });
});
