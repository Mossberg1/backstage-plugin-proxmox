export type ProxmoxApiClientOptions = {
  host: string;
  port: number;
  user: string;
  realm: string;
  tokenId: string;
  tokenSecret: string;
};

export class ProxmoxApiClient {
  private readonly _baseUrl: string;
  private readonly _authHeader: string;

  constructor(options: ProxmoxApiClientOptions) {
    this._baseUrl = `https://${options.host}:${options.port}/api2/json`;
    this._authHeader = `PVEAPIToken=${options.user}@${options.realm}!${options.tokenId}=${options.tokenSecret}`;
  }

  public async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this._baseUrl}${endpoint}`, {
      headers: { Authorization: this._authHeader },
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
    });

    if (!response.ok) {
      throw new Error(`Proxmox API error: ${response.statusText}`);
    }

    return response.json() as T;
  }
}
