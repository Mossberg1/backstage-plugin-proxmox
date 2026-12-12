import {
  LoggerService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import { ProxmoxApiClient, ProxmoxApiClientOptions } from './ProxmoxApiClient';

type Config = ReturnType<RootConfigService['getConfig']>;

const CLUSTER_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;

export function createProxmoxClients(
  config: RootConfigService,
  logger: LoggerService,
): Map<string, ProxmoxApiClient> {
  const clusterConfigs = config.getConfigArray('proxmox.clusters');
  if (clusterConfigs.length === 0) {
    throw new Error('proxmox.clusters must contain at least one cluster');
  }

  const clients = new Map<string, ProxmoxApiClient>();
  for (const clusterConfig of clusterConfigs) {
    const name = clusterConfig.getString('name');
    assertValidName(name);
    if (clients.has(name)) {
      throw new Error(`Duplicate Proxmox cluster name "${name}"`);
    }
    const options = readClusterOptions(clusterConfig);
    assertValidTls(name, options);
    if (options.allowInsecure) {
      logger.warn(
        `Proxmox cluster "${name}" has allowInsecure enabled: TLS certificate verification is disabled`,
      );
    }
    clients.set(name, new ProxmoxApiClient(options));
  }
  return clients;
}

function assertValidName(name: string): void {
  if (!CLUSTER_NAME_PATTERN.test(name)) {
    throw new Error(
      `Invalid Proxmox cluster name "${name}": use only letters, digits, "_" and "-"`,
    );
  }
}

function assertValidTls(name: string, options: ProxmoxApiClientOptions): void {
  if (options.caCert && options.allowInsecure) {
    throw new Error(
      `Proxmox cluster "${name}" sets both caCert and allowInsecure: use only one`,
    );
  }
}

function readClusterOptions(clusterConfig: Config): ProxmoxApiClientOptions {
  return {
    host: clusterConfig.getString('host'),
    port: clusterConfig.getNumber('port'),
    user: clusterConfig.getString('user'),
    realm: clusterConfig.getString('realm'),
    tokenId: clusterConfig.getString('tokenId'),
    tokenSecret: clusterConfig.getString('tokenSecret'),
    caCert: clusterConfig.getOptionalString('caCert'),
    allowInsecure: clusterConfig.getOptionalBoolean('allowInsecure') ?? false,
  };
}
