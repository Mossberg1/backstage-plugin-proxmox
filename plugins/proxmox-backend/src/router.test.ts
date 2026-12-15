import express from 'express';
import request from 'supertest';
import { mockErrorHandler } from '@backstage/backend-test-utils';
import { NotFoundError } from '@backstage/errors';
import { ProxmoxGuest } from '@internal/backstage-plugin-proxmox-common';
import { ProxmoxCluster } from './api/ProxmoxCluster';
import { createRouter } from './router';

const CLUSTER_NAME = 'prod';
const UNKNOWN_CLUSTER_NAME = 'lab';
const GUEST_VMID = 100;
const UNKNOWN_VMID = 999;
const GUEST_STATUS = { status: 'running', cpu: 0.25 };
const GUEST_RRD = [{ time: 1, cpu: 0.25 }];
const INVALID_VMIDS = ['abc', '0', '-1', '1.5', '1e3'];

function guest(cluster: string, vmid: number): ProxmoxGuest {
  return {
    cluster,
    node: 'pve1',
    vmid,
    name: `guest-${vmid}`,
    type: 'qemu',
    status: 'running',
    cpu: 0.25,
    mem: 512,
    maxmem: 1024,
    uptime: 3600,
  };
}

function upCluster(name: string, guests: ProxmoxGuest[]) {
  return {
    name,
    listGuests: async () => guests,
  } as unknown as ProxmoxCluster;
}

function downCluster(name: string, message: string) {
  return {
    name,
    listGuests: async () => {
      throw new Error(message);
    },
  } as unknown as ProxmoxCluster;
}

async function sendGetRequest(
  clusters: ProxmoxCluster[],
  path: string,
): Promise<request.Response> {
  const app = express()
    .use(await createRouter({ clusters }))
    .use(mockErrorHandler());
  return request(app).get(path);
}

async function getGuests(
  clusters: ProxmoxCluster[],
): Promise<request.Response> {
  return sendGetRequest(clusters, '/guests');
}

describe('GET /guests', () => {
  test('merges the guests of all clusters', async () => {
    const response = await getGuests([
      upCluster('prod', [guest('prod', 100), guest('prod', 101)]),
      upCluster('lab', [guest('lab', 200)]),
    ]);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      guests: [guest('prod', 100), guest('prod', 101), guest('lab', 200)],
      errors: [],
    });
  });

  test('returns the other clusters when one is down', async () => {
    const response = await getGuests([
      upCluster('prod', [guest('prod', 100)]),
      downCluster('lab', 'fetch failed'),
    ]);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      guests: [guest('prod', 100)],
      errors: [{ cluster: 'lab', message: 'fetch failed' }],
    });
  });

  test('returns an error per cluster when all are down', async () => {
    const response = await getGuests([
      downCluster('prod', 'Proxmox API error: Unauthorized'),
      downCluster('lab', 'fetch failed'),
    ]);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      guests: [],
      errors: [
        { cluster: 'prod', message: 'Proxmox API error: Unauthorized' },
        { cluster: 'lab', message: 'fetch failed' },
      ],
    });
  });
});

function assertKnownVmid(requested: number, known: number): void {
  if (requested !== known) {
    throw new NotFoundError(`Guest ${requested} not found`);
  }
}

function createGuestCluster(
  name: string = CLUSTER_NAME,
  vmid: number = GUEST_VMID,
): ProxmoxCluster {
  return {
    name,
    getGuestStatus: jest.fn(async (requested: number) => {
      assertKnownVmid(requested, vmid);
      return GUEST_STATUS;
    }),
    getGuestRrd: jest.fn(async (requested: number) => {
      assertKnownVmid(requested, vmid);
      return GUEST_RRD;
    }),
  } as unknown as ProxmoxCluster;
}

describe('GET /guests/:cluster/:vmid', () => {
  test('returns the guest status', async () => {
    const cluster = createGuestCluster();

    const response = await sendGetRequest(
      [cluster],
      `/guests/${CLUSTER_NAME}/${GUEST_VMID}`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual(GUEST_STATUS);
    expect(cluster.getGuestStatus).toHaveBeenCalledWith(GUEST_VMID);
  });

  test('returns 404 for an unknown vmid', async () => {
    const response = await sendGetRequest(
      [createGuestCluster()],
      `/guests/${CLUSTER_NAME}/${UNKNOWN_VMID}`,
    );

    expect(response.status).toBe(404);
  });

  test('rejects an unknown cluster', async () => {
    const cluster = createGuestCluster();

    const response = await sendGetRequest(
      [cluster],
      `/guests/${UNKNOWN_CLUSTER_NAME}/${GUEST_VMID}`,
    );

    expect(response.status).toBe(400);
    expect(cluster.getGuestStatus).not.toHaveBeenCalled();
  });

  test.each(INVALID_VMIDS)('rejects vmid %s', async vmid => {
    const cluster = createGuestCluster();

    const response = await sendGetRequest(
      [cluster],
      `/guests/${CLUSTER_NAME}/${vmid}`,
    );

    expect(response.status).toBe(400);
    expect(cluster.getGuestStatus).not.toHaveBeenCalled();
  });
});

describe('GET /guests/:cluster/:vmid/rrd', () => {
  test('returns the guest metrics', async () => {
    const cluster = createGuestCluster();

    const response = await sendGetRequest(
      [cluster],
      `/guests/${CLUSTER_NAME}/${GUEST_VMID}/rrd?timeframe=week`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual(GUEST_RRD);
    expect(cluster.getGuestRrd).toHaveBeenCalledWith(GUEST_VMID, 'week');
  });

  test('returns 404 for an unknown vmid', async () => {
    const response = await sendGetRequest(
      [createGuestCluster()],
      `/guests/${CLUSTER_NAME}/${UNKNOWN_VMID}/rrd?timeframe=hour`,
    );

    expect(response.status).toBe(404);
  });

  test('rejects an unknown cluster', async () => {
    const cluster = createGuestCluster();

    const response = await sendGetRequest(
      [cluster],
      `/guests/${UNKNOWN_CLUSTER_NAME}/${GUEST_VMID}/rrd?timeframe=hour`,
    );

    expect(response.status).toBe(400);
    expect(cluster.getGuestRrd).not.toHaveBeenCalled();
  });

  test.each(INVALID_VMIDS)('rejects vmid %s', async vmid => {
    const cluster = createGuestCluster();

    const response = await sendGetRequest(
      [cluster],
      `/guests/${CLUSTER_NAME}/${vmid}/rrd?timeframe=hour`,
    );

    expect(response.status).toBe(400);
    expect(cluster.getGuestRrd).not.toHaveBeenCalled();
  });

  test.each(['', '?timeframe=year', '?timeframe=hour&timeframe=day'])(
    'rejects timeframe query %p',
    async query => {
      const cluster = createGuestCluster();

      const response = await sendGetRequest(
        [cluster],
        `/guests/${CLUSTER_NAME}/${GUEST_VMID}/rrd${query}`,
      );

      expect(response.status).toBe(400);
      expect(cluster.getGuestRrd).not.toHaveBeenCalled();
    },
  );
});
