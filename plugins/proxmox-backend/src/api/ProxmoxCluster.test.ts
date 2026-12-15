import { NotFoundError } from '@backstage/errors';
import { ProxmoxApiClient } from './ProxmoxApiClient';
import { ProxmoxCluster } from './ProxmoxCluster';

const CLUSTER_NAME = 'prod';
const GUEST_NODE = 'pve2';
const GUEST_TYPE = 'lxc';
const VM_TYPE = 'qemu';
const GUEST_VMID = 101;
const GUEST_NAME = 'example-guest';
const UNKNOWN_VMID = 999;

function createMockClient(
  guestData: unknown,
  vmid: number = GUEST_VMID,
  type: string = GUEST_TYPE,
): ProxmoxApiClient {
  return {
    get: jest.fn(async (endpoint: string) =>
      endpoint === '/cluster/resources?type=vm'
        ? {
            data: [{ node: GUEST_NODE, vmid, type, name: GUEST_NAME }],
          }
        : { data: guestData },
    ),
  } as unknown as ProxmoxApiClient;
}

describe('ProxmoxCluster.getGuestStatus', () => {
  test('reads the status from the node the guest is on', async () => {
    const status = { status: 'running', cpu: 0.1 };
    const client = createMockClient(status);

    const result = await new ProxmoxCluster(
      CLUSTER_NAME,
      client,
    ).getGuestStatus(GUEST_VMID);

    expect(client.get).toHaveBeenCalledWith(
      `/nodes/${GUEST_NODE}/${GUEST_TYPE}/${GUEST_VMID}/status/current`,
    );
    expect(result).toEqual({
      ...status,
      node: GUEST_NODE,
      name: GUEST_NAME,
      type: GUEST_TYPE,
    });
  });

  test('leaves out disk usage a VM reports as 0', async () => {
    const client = createMockClient({ disk: 0 }, GUEST_VMID, VM_TYPE);

    const result = await new ProxmoxCluster(
      CLUSTER_NAME,
      client,
    ).getGuestStatus(GUEST_VMID);

    expect(result.disk).toBeUndefined();
  });

  test('keeps disk usage a container reports as 0', async () => {
    const client = createMockClient({ disk: 0 });

    const result = await new ProxmoxCluster(
      CLUSTER_NAME,
      client,
    ).getGuestStatus(GUEST_VMID);

    expect(result.disk).toBe(0);
  });

  test('throws NotFoundError for an unknown vmid', async () => {
    const cluster = new ProxmoxCluster(CLUSTER_NAME, createMockClient({}));

    await expect(cluster.getGuestStatus(UNKNOWN_VMID)).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe('ProxmoxCluster.getGuestRrd', () => {
  test('reads the metrics from the node the guest is on', async () => {
    const points = [{ time: 1, cpu: 0.1 }];
    const client = createMockClient(points);

    const result = await new ProxmoxCluster(CLUSTER_NAME, client).getGuestRrd(
      GUEST_VMID,
      'day',
    );

    expect(client.get).toHaveBeenCalledWith(
      `/nodes/${GUEST_NODE}/${GUEST_TYPE}/${GUEST_VMID}/rrddata?timeframe=day&cf=AVERAGE`,
    );
    expect(result).toEqual(points);
  });

  test('throws NotFoundError for an unknown vmid', async () => {
    const cluster = new ProxmoxCluster(CLUSTER_NAME, createMockClient([]));

    await expect(cluster.getGuestRrd(UNKNOWN_VMID, 'hour')).rejects.toThrow(
      NotFoundError,
    );
  });
});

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
