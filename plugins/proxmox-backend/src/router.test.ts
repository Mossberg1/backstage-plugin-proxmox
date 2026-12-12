import express from 'express';
import request from 'supertest';
import { ProxmoxGuest } from '@internal/backstage-plugin-proxmox-common';
import { ProxmoxCluster } from './api/ProxmoxCluster';
import { createRouter } from './router';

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

async function getGuests(clusters: ProxmoxCluster[]) {
  const app = express().use(await createRouter({ clusters }));
  return request(app).get('/guests');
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
