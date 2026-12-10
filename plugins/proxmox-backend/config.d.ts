export interface Config {
  proxmox: {
    /** Proxmox clusters to connect to. Names must be unique. */
    clusters: Array<{
      /** Identifier used in annotations and URLs. Letters, digits, `_` and `-` only. */
      name: string;
      host: string;
      port: number;
      user: string;
      realm: string;
      tokenId: string;
      /** @visibility secret */
      tokenSecret: string;
    }>;
  };
}
