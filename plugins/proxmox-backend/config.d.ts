export interface Config {
  proxmox: {
    clusters: Array<{
      name: string;
      host: string;
      port: number;
      user: string;
      realm: string;
      tokenId: string;
      /** @visibility secret */
      tokenSecret: string;
      caCert?: string;
      allowInsecure?: boolean;
    }>;
  };
}
