import { ProxmoxGuest } from '@internal/backstage-plugin-proxmox-common';
import { ProxmoxApiClient } from './ProxmoxApiClient';

export class ProxmoxCluster {
  constructor(
    readonly name: string,
    private readonly client: ProxmoxApiClient,
  ) {}

  async listGuests(): Promise<ProxmoxGuest[]> {
    const response = await this.client.get<{
      data: (Omit<ProxmoxGuest, 'cluster'> & { template?: number })[];
    }>('/cluster/resources?type=vm');
    return response.data
      .filter(resource => resource.template !== 1)
      .map(resource => ({
        cluster: this.name,
        node: resource.node,
        vmid: resource.vmid,
        name: resource.name ?? String(resource.vmid),
        type: resource.type,
        status: resource.status ?? 'unknown',
        cpu: resource.cpu ?? 0,
        mem: resource.mem ?? 0,
        maxmem: resource.maxmem ?? 0,
        uptime: resource.uptime ?? 0,
      }));
  }
}
