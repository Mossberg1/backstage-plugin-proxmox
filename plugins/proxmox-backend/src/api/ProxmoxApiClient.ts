import { Agent, fetch } from 'undici';

const REQUEST_TIMEOUT_MS = 10_000;

export type ProxmoxApiClientOptions = {
  host: string;
  port: number;
  user: string;
  realm: string;
  tokenId: string;
  tokenSecret: string;
  caCert?: string;
  allowInsecure?: boolean;
};

export class ProxmoxApiClient {
  private readonly _baseUrl: string;
  private readonly _authHeader: string;
  private readonly _dispatcher: Agent;

  constructor(options: ProxmoxApiClientOptions) {
    this._baseUrl = `https://${options.host}:${options.port}/api2/json`;
    this._authHeader = `PVEAPIToken=${options.user}@${options.realm}!${options.tokenId}=${options.tokenSecret}`;
    this._dispatcher = new Agent({
      connect: {
        ca: options.caCert,
        rejectUnauthorized: !options.allowInsecure,
      },
    });
  }

  public async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this._baseUrl}${endpoint}`, {
      headers: { Authorization: this._authHeader },
      dispatcher: this._dispatcher,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Proxmox API error: ${response.statusText}`);
    }

    return response.json() as T;
  }

  public async post<T>(endpoint: string, body: unknown): Promise<T> {
    const response = await fetch(`${this._baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: this._authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      dispatcher: this._dispatcher,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Proxmox API error: ${response.statusText}`);
    }

    return response.json() as T;
  }
}
