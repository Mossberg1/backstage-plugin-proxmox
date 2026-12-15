import { NotFoundError } from '@backstage/errors';
import {
  ProxmoxGuest,
  ProxmoxGuestStatus,
  ProxmoxRrdPoint,
  ProxmoxRrdTimeframe,
} from '@internal/backstage-plugin-proxmox-common';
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

  async getGuestStatus(vmid: number): Promise<ProxmoxGuestStatus> {
    const path = await this.guestPath(vmid);
    const response = await this.client.get<{ data: ProxmoxGuestStatus }>(
      `${path}/status/current`,
    );
    return response.data;
  }

  async getGuestRrd(
    vmid: number,
    timeframe: ProxmoxRrdTimeframe,
  ): Promise<ProxmoxRrdPoint[]> {
    const path = await this.guestPath(vmid);
    const response = await this.client.get<{ data: ProxmoxRrdPoint[] }>(
      `${path}/rrddata?timeframe=${timeframe}&cf=AVERAGE`,
    );
    return response.data;
  }

  private async guestPath(vmid: number): Promise<string> {
    const response = await this.client.get<{
      data: Pick<ProxmoxGuest, 'node' | 'type' | 'vmid'>[];
    }>('/cluster/resources?type=vm');
    const guest = response.data.find(resource => resource.vmid === vmid);
    if (!guest) {
      throw new NotFoundError(
        `Guest ${vmid} not found in cluster ${this.name}`,
      );
    }
    return `/nodes/${guest.node}/${guest.type}/${vmid}`;
  }
}
