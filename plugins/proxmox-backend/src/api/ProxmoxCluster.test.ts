import { ProxmoxApiClient } from './ProxmoxApiClient';
import { ProxmoxCluster } from './ProxmoxCluster';

describe('ProxmoxCluster.listGuests', () => {
  test('returns the VMs and containers of this cluster', async () => {
    const client = {
      get: jest.fn().mockResolvedValue({
        data: [
          {
            id: 'qemu/100',
            node: 'pve1',
            vmid: 100,
            name: 'web',
            type: 'qemu',
            status: 'running',
            cpu: 0.25,
            mem: 512,
            maxmem: 1024,
            uptime: 3600,
          },
          {
            id: 'lxc/101',
            node: 'pve2',
            vmid: 101,
            name: 'dns',
            type: 'lxc',
            status: 'stopped',
            cpu: 0,
            mem: 0,
            maxmem: 256,
            uptime: 0,
          },
        ],
      }),
    } as unknown as ProxmoxApiClient;

    const guests = await new ProxmoxCluster('prod', client).listGuests();

    expect(client.get).toHaveBeenCalledWith('/cluster/resources?type=vm');
    expect(guests).toEqual([
      {
        cluster: 'prod',
        node: 'pve1',
        vmid: 100,
        name: 'web',
        type: 'qemu',
        status: 'running',
        cpu: 0.25,
        mem: 512,
        maxmem: 1024,
        uptime: 3600,
      },
      {
        cluster: 'prod',
        node: 'pve2',
        vmid: 101,
        name: 'dns',
        type: 'lxc',
        status: 'stopped',
        cpu: 0,
        mem: 0,
        maxmem: 256,
        uptime: 0,
      },
    ]);
  });
});
