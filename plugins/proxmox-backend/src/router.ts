import express from 'express';
import Router from 'express-promise-router';
import { toError } from '@backstage/errors';
import { ProxmoxGuest } from '@internal/backstage-plugin-proxmox-common';
import { ProxmoxCluster } from './api/ProxmoxCluster';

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

    const guests: ProxmoxGuest[] = [];
    const errors: { cluster: string; message: string }[] = [];
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        guests.push(...result.value);
      } else {
        errors.push({
          cluster: clusters[index].name,
          message: toError(result.reason).message,
        });
      }
    });

    res.json({ guests, errors });
  });

  return router;
}
