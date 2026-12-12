import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './router';
import { createProxmoxClients } from './api/createProxmoxClients';

export const proxmoxPlugin = createBackendPlugin({
  pluginId: 'proxmox',
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
      },
      async init({ config, httpRouter, logger }) {
        const clients = createProxmoxClients(config, logger);
        httpRouter.use(
          await createRouter({
            clients,
          }),
        );
      },
    });
  },
});
