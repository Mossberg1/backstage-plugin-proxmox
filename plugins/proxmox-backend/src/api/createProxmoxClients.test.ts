import { mockServices } from '@backstage/backend-test-utils';
import { JsonObject } from '@backstage/types';
import { createProxmoxClients } from './createProxmoxClients';

const mockFetch = jest.fn();
global.fetch = mockFetch;

const SECRET = 'super-secret-token';

function cluster(name: string, host = `${name}.example.com`): JsonObject {
  return {
    name,
    host,
    port: 8006,
    user: 'backstage',
    realm: 'pve',
    tokenId: 'reader',
    tokenSecret: SECRET,
  };
}

function create(clusters: JsonObject[]) {
  return createProxmoxClients(
    mockServices.rootConfig({ data: { proxmox: { clusters } } }),
  );
}

function errorFrom(fn: () => unknown): Error {
  try {
    fn();
  } catch (error) {
    return error as Error;
  }
  throw new Error('Expected function to throw');
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockResolvedValue({ ok: true, json: async () => ({}) });
});

describe('createProxmoxClients', () => {
  test('creates a client for a single cluster', () => {
    const clients = create([cluster('prod')]);
    expect([...clients.keys()]).toEqual(['prod']);
  });

  test('creates a client per cluster that calls its own host', async () => {
    const clients = create([cluster('prod'), cluster('lab')]);

    await clients.get('prod')!.get('/version');
    await clients.get('lab')!.get('/version');

    expect(mockFetch.mock.calls.map(([url]) => url)).toEqual([
      'https://prod.example.com:8006/api2/json/version',
      'https://lab.example.com:8006/api2/json/version',
    ]);
  });

  test('throws on a duplicate cluster name', () => {
    expect(() => create([cluster('prod'), cluster('prod')])).toThrow(
      'Duplicate Proxmox cluster name "prod"',
    );
  });

  test('throws on a name unsafe for annotations and URLs', () => {
    expect(() => create([cluster('prod/eu')])).toThrow(
      'Invalid Proxmox cluster name "prod/eu"',
    );
  });

  test('throws when no clusters are configured', () => {
    expect(() => create([])).toThrow(
      'proxmox.clusters must contain at least one cluster',
    );
  });

  test('throws when a required field is missing', () => {
    const { host: _host, ...withoutHost } = cluster('prod');
    expect(() => create([withoutHost])).toThrow(/host/);
  });

  test('never includes the token secret in error messages', () => {
    const errors = [
      errorFrom(() => create([cluster('prod'), cluster('prod')])),
      errorFrom(() => create([cluster('prod/eu')])),
      errorFrom(() => create([{ ...cluster('prod'), port: 'not-a-number' }])),
    ];
    for (const error of errors) {
      expect(error.message).not.toContain(SECRET);
    }
  });
});
