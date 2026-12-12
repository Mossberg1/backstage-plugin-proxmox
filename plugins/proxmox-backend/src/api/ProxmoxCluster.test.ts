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

  test('skips VM and container templates', async () => {
    const client = {
      get: jest.fn().mockResolvedValue({
        data: [
          { node: 'pve1', vmid: 100, type: 'qemu', name: 'web', template: 0 },
          { node: 'pve1', vmid: 9000, type: 'qemu', name: 'tpl', template: 1 },
          { node: 'pve1', vmid: 9001, type: 'lxc', name: 'ct', template: 1 },
        ],
      }),
    } as unknown as ProxmoxApiClient;

    const guests = await new ProxmoxCluster('prod', client).listGuests();

    expect(guests.map(guest => guest.vmid)).toEqual([100]);
  });

  test('fills in fields Proxmox leaves out', async () => {
    const client = {
      get: jest.fn().mockResolvedValue({
        data: [{ node: 'pve3', vmid: 300, type: 'lxc' }],
      }),
    } as unknown as ProxmoxApiClient;

    const guests = await new ProxmoxCluster('prod', client).listGuests();

    expect(guests).toEqual([
      {
        cluster: 'prod',
        node: 'pve3',
        vmid: 300,
        name: '300',
        type: 'lxc',
        status: 'unknown',
        cpu: 0,
        mem: 0,
        maxmem: 0,
        uptime: 0,
      },
    ]);
  });
});
