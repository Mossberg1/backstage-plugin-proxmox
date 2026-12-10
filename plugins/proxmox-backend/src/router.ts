import express from 'express';
import Router from 'express-promise-router';
import { ProxmoxApiClient } from './api/ProxmoxApiClient';

// `clients` is unused until the first route is added (#8).
export async function createRouter(_options: {
  clients: Map<string, ProxmoxApiClient>;
}): Promise<express.Router> {
  const router = Router();
  router.use(express.json());

  return router;
}
