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
    const guest = await this.findGuest(vmid);
    const response = await this.client.get<{
      data: Omit<ProxmoxGuestStatus, 'node' | 'name' | 'type' | 'disk'> & {
        disk: number;
      };
    }>(`${guestPath(guest)}/status/current`);
    const { disk, ...status } = response.data;
    return {
      ...status,
      node: guest.node,
      name: guest.name,
      type: guest.type,
      disk: guest.type === 'qemu' && !disk ? undefined : disk,
    };
  }

  async getGuestRrd(
    vmid: number,
    timeframe: ProxmoxRrdTimeframe,
  ): Promise<ProxmoxRrdPoint[]> {
    const guest = await this.findGuest(vmid);
    const response = await this.client.get<{ data: ProxmoxRrdPoint[] }>(
      `${guestPath(guest)}/rrddata?timeframe=${timeframe}&cf=AVERAGE`,
    );
    return response.data;
  }

  private async findGuest(vmid: number): Promise<ProxmoxGuest> {
    const guests = await this.listGuests();
    const guest = guests.find(g => g.vmid === vmid);
    if (!guest) {
      throw new NotFoundError(
        `Guest ${vmid} not found in cluster ${this.name}`,
      );
    }
    return guest;
  }
}

function guestPath(guest: ProxmoxGuest): string {
  return `/nodes/${guest.node}/${guest.type}/${guest.vmid}`;
}
