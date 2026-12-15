import express from 'express';
import Router from 'express-promise-router';
import { InputError, toError } from '@backstage/errors';
import {
  isValidVmid,
  PROXMOX_RRD_TIMEFRAMES,
  ProxmoxGuestsResponse,
  ProxmoxRrdTimeframe,
} from '@internal/backstage-plugin-proxmox-common';
import { ProxmoxCluster } from './api/ProxmoxCluster';

function isRrdTimeframe(value: unknown): value is ProxmoxRrdTimeframe {
  return (PROXMOX_RRD_TIMEFRAMES as readonly unknown[]).includes(value);
}

function parseGuestParams(
  clusters: ProxmoxCluster[],
  params: { cluster: string; vmid: string },
): { cluster: ProxmoxCluster; vmid: number } {
  const cluster = clusters.find(c => c.name === params.cluster);
  if (!cluster) {
    throw new InputError(`Unknown cluster: ${params.cluster}`);
  }
  if (!isValidVmid(params.vmid)) {
    throw new InputError(`Invalid vmid: ${params.vmid}`);
  }
  return { cluster, vmid: Number(params.vmid) };
}

export async function createRouter({
  clusters,
}: {
  clusters: ProxmoxCluster[];
}): Promise<express.Router> {
  const router = Router();
  router.use(express.json());

  router.get('/guests', async (_req, res) => {
    const results = await Promise.allSettled(
      clusters.map(cluster => cluster.listGuests()),
    );

    const body: ProxmoxGuestsResponse = { guests: [], errors: [] };
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        body.guests.push(...result.value);
      } else {
        body.errors.push({
          cluster: clusters[index].name,
          message: toError(result.reason).message,
        });
      }
    });

    res.json(body);
  });

  router.get('/guests/:cluster/:vmid', async (req, res) => {
    const { cluster, vmid } = parseGuestParams(clusters, req.params);
    res.json(await cluster.getGuestStatus(vmid));
  });

  router.get('/guests/:cluster/:vmid/rrd', async (req, res) => {
    const { cluster, vmid } = parseGuestParams(clusters, req.params);
    const timeframe = req.query.timeframe;
    if (!isRrdTimeframe(timeframe)) {
      throw new InputError(`Invalid timeframe: ${timeframe}`);
    }
    res.json(await cluster.getGuestRrd(vmid, timeframe));
  });

  return router;
}
