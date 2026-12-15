import {
  formatGiB,
  formatGuestType,
  formatPercent,
  formatUptime,
} from './format';

const GIB = 1024 ** 3;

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
