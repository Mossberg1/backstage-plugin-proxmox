import { RootConfigService } from '@backstage/backend-plugin-api';
import { ProxmoxApiClient, ProxmoxApiClientOptions } from './ProxmoxApiClient';

type Config = ReturnType<RootConfigService['getConfig']>;

const CLUSTER_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * Creates one Proxmox API client per cluster in `proxmox.clusters`, keyed by cluster name.
 * Throws on an empty list, duplicate names or names unsafe for annotations and URLs.
 */
export function createProxmoxClients(
  config: RootConfigService,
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
    clients.set(name, new ProxmoxApiClient(readClusterOptions(clusterConfig)));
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

function readClusterOptions(clusterConfig: Config): ProxmoxApiClientOptions {
  return {
    host: clusterConfig.getString('host'),
    port: clusterConfig.getNumber('port'),
    user: clusterConfig.getString('user'),
    realm: clusterConfig.getString('realm'),
    tokenId: clusterConfig.getString('tokenId'),
    tokenSecret: clusterConfig.getString('tokenSecret'),
  };
}
