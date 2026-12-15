import { parseGuestAnnotation } from './annotation';

describe('parseGuestAnnotation', () => {
  it.each([
    ['prod/104', { cluster: 'prod', vmid: '104' }],
    [' prod/104 ', { cluster: 'prod', vmid: '104' }],
    ['prod', undefined],
    ['prod/0', undefined],
    ['prod/abc', undefined],
    ['prod/104/extra', undefined],
    ['/104', undefined],
  ])('parses %j', (value, expected) => {
    expect(parseGuestAnnotation(value)).toEqual(expected);
  });
});
