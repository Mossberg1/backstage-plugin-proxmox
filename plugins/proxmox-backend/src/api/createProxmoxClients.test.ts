import { mockServices } from '@backstage/backend-test-utils';
import { JsonObject } from '@backstage/types';
import { Agent, fetch } from 'undici';
import { createProxmoxClients } from './createProxmoxClients';

jest.mock('undici', () => ({ fetch: jest.fn(), Agent: jest.fn() }));

const mockFetch = fetch as jest.Mock;
const MockAgent = Agent as unknown as jest.Mock;

const SECRET = 'super-secret-token';
const PEM = '-----BEGIN CERTIFICATE-----\nabc\n-----END CERTIFICATE-----';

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

function create(clusters: JsonObject[], logger = mockServices.logger.mock()) {
  return createProxmoxClients(
    mockServices.rootConfig({ data: { proxmox: { clusters } } }),
    logger,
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
      errorFrom(() =>
        create([{ ...cluster('prod'), caCert: PEM, allowInsecure: true }]),
      ),
    ];
    for (const error of errors) {
      expect(error.message).not.toContain(SECRET);
    }
  });

  test('verifies certificates by default', () => {
    create([cluster('prod')]);
    expect(MockAgent).toHaveBeenCalledWith({
      connect: { ca: undefined, rejectUnauthorized: true },
    });
  });

  test('passes caCert to the cluster client', () => {
    create([{ ...cluster('prod'), caCert: PEM }]);
    expect(MockAgent).toHaveBeenCalledWith({
      connect: { ca: PEM, rejectUnauthorized: true },
    });
  });

  test('passes allowInsecure to the cluster client', () => {
    create([{ ...cluster('lab'), allowInsecure: true }]);
    expect(MockAgent).toHaveBeenCalledWith({
      connect: { ca: undefined, rejectUnauthorized: false },
    });
  });

  test('warns once per cluster with allowInsecure, without the secret', () => {
    const logger = mockServices.logger.mock();
    create(
      [
        cluster('prod'),
        { ...cluster('lab'), allowInsecure: true },
        { ...cluster('dev'), allowInsecure: false },
      ],
      logger,
    );
    expect(logger.warn).toHaveBeenCalledTimes(1);
    const [message] = (logger.warn as jest.Mock).mock.calls[0];
    expect(message).toContain('"lab"');
    expect(message).not.toContain(SECRET);
  });

  test('throws when a cluster sets both caCert and allowInsecure', () => {
    expect(() =>
      create([{ ...cluster('prod'), caCert: PEM, allowInsecure: true }]),
    ).toThrow('Proxmox cluster "prod" sets both caCert and allowInsecure');
  });
});
