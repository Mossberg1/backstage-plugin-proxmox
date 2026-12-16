import {
  formatGiB,
  formatGuestType,
  formatPercent,
  formatRrdTime,
  formatUptime,
} from './format';

const GIB = 1024 ** 3;
const RRD_TIME = new Date(2023, 10, 15, 12, 30).getTime() / 1000;

describe('formatGuestType', () => {
  it.each([
    ['qemu', 'VM'],
    ['lxc', 'Container'],
  ] as const)('formats %s as %s', (type, expected) => {
    expect(formatGuestType(type)).toBe(expected);
  });
});

describe('formatPercent', () => {
  it.each([
    [0, '0.0%'],
    [0.123, '12.3%'],
    [1, '100.0%'],
  ])('formats %d as %s', (ratio, expected) => {
    expect(formatPercent(ratio)).toBe(expected);
  });
});

describe('formatGiB', () => {
  it.each([
    [0, '0.0'],
    [GIB / 2, '0.5'],
    [64 * GIB, '64.0'],
  ])('formats %d bytes as %s', (bytes, expected) => {
    expect(formatGiB(bytes)).toBe(expected);
  });
});

describe('formatUptime', () => {
  it.each([
    [0, '-'],
    [59, '0m'],
    [5 * 60, '5m'],
    [2 * 3600 + 5 * 60, '2h 5m'],
    [3 * 86400 + 4 * 3600 + 5 * 60, '3d 4h'],
  ])('formats %d seconds as %s', (seconds, expected) => {
    expect(formatUptime(seconds)).toBe(expected);
  });
});

describe('formatRrdTime', () => {
  it.each(['hour', 'day'] as const)(
    'shows the time of day for %s',
    timeframe => {
      expect(formatRrdTime(RRD_TIME, timeframe)).toMatch(/\d{2}:\d{2}/);
    },
  );

  it('shows the date for week', () => {
    expect(formatRrdTime(RRD_TIME, 'week')).toMatch(/Nov 15/);
  });
});
