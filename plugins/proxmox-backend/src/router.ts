import { HttpAuthService } from '@backstage/backend-plugin-api';
import { InputError } from '@backstage/errors';
import { z } from 'zod/v3';
import express from 'express';
import Router from 'express-promise-router';
import { ProxmoxApiClient } from './api/ProxmoxApiClient';

export async function createRouter({
  httpAuth,
}: {
  httpAuth: HttpAuthService;
  clients: Map<string, ProxmoxApiClient>;
}): Promise<express.Router> {
  const router = Router();
  router.use(express.json()); 

  return router;
}
