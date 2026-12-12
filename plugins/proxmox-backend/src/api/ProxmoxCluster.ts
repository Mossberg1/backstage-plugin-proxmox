import { ProxmoxGuest } from '@internal/backstage-plugin-proxmox-common';
import { ProxmoxApiClient } from './ProxmoxApiClient';

export class ProxmoxCluster {
  constructor(
    readonly name: string,
    private readonly client: ProxmoxApiClient,
  ) {}

  async listGuests(): Promise<ProxmoxGuest[]> {
    const response = await this.client.get<{
      data: Omit<ProxmoxGuest, 'cluster'>[];
    }>('/cluster/resources?type=vm');
    return response.data.map(
      ({ node, vmid, name, type, status, cpu, mem, maxmem, uptime }) => ({
        cluster: this.name,
        node,
        vmid,
        name,
        type,
        status,
        cpu,
        mem,
        maxmem,
        uptime,
      }),
    );
  }
}
