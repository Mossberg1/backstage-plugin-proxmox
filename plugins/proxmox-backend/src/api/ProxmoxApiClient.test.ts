import { Agent, fetch } from 'undici';
import { ProxmoxApiClient, ProxmoxApiClientOptions } from './ProxmoxApiClient';

jest.mock('undici', () => ({ fetch: jest.fn(), Agent: jest.fn() }));

const mockFetch = fetch as jest.Mock;
const MockAgent = Agent as unknown as jest.Mock;

const mockresponseOk: Partial<Response> = {
  ok: true,
  status: 200,
  json: async () => ({
    message: 'Hello, World!',
  }),
};

const mockresponseFailure: Partial<Response> = {
  ok: false,
  status: 418,
};

const options: ProxmoxApiClientOptions = {
  host: '',
  port: 0,
  user: '',
  realm: '',
  tokenId: '',
  tokenSecret: '',
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('get', () => {
  test('should return response', async () => {
    mockFetch.mockResolvedValue(mockresponseOk);
    const client = new ProxmoxApiClient(options);
    const response = await client.get('/test');
    expect(response).toEqual(await mockresponseOk.json!());
  });

  test('fetch should be called with correct parameters', async () => {
    mockFetch.mockResolvedValue(mockresponseOk);
    const client = new ProxmoxApiClient(options);
    await client.get('/test');
    expect(mockFetch).toHaveBeenCalledWith('https://:0/api2/json/test', {
      headers: { Authorization: 'PVEAPIToken=@!=' },
      dispatcher: expect.any(Agent),
      signal: expect.any(AbortSignal),
    });
  });

  test('should throw error when response not ok', async () => {
    mockFetch.mockResolvedValue(mockresponseFailure);
    const client = new ProxmoxApiClient(options);
    await expect(client.get('/test')).rejects.toThrow('Proxmox API error');
  });
});

describe('post', () => {
  const mockBody = { message: 'Hi!' };

  test('should return response', async () => {
    mockFetch.mockResolvedValue(mockresponseOk);
    const client = new ProxmoxApiClient(options);
    const response = await client.post('/test', mockBody);
    expect(response).toEqual(await mockresponseOk.json!());
  });

  test('should call fetch with correct parameters', async () => {
    mockFetch.mockResolvedValue(mockresponseOk);
    const client = new ProxmoxApiClient(options);
    await client.post('/test', mockBody);
    expect(mockFetch).toHaveBeenCalledWith('https://:0/api2/json/test', {
      method: 'POST',
      headers: {
        Authorization: 'PVEAPIToken=@!=',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(mockBody),
      dispatcher: expect.any(Agent),
      signal: expect.any(AbortSignal),
    });
  });

  test('should throw when response not ok', async () => {
    mockFetch.mockResolvedValue(mockresponseFailure);
    const client = new ProxmoxApiClient(options);
    await expect(client.post('/test', mockBody)).rejects.toThrow(
      'Proxmox API error',
    );
  });
});

describe('TLS', () => {
  test('reuses one agent for all requests', async () => {
    mockFetch.mockResolvedValue(mockresponseOk);
    const client = new ProxmoxApiClient(options);
    await client.get('/a');
    await client.post('/b', {});
    const [first, second] = mockFetch.mock.calls.map(
      ([, init]) => init.dispatcher,
    );
    expect(MockAgent).toHaveBeenCalledTimes(1);
    expect(first).toBe(second);
  });
});
