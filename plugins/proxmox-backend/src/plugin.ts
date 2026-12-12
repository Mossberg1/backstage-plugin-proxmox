import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './router';
import { createProxmoxClients } from './api/createProxmoxClients';
import { ProxmoxCluster } from './api/ProxmoxCluster';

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
        const clusters = [...clients].map(
          ([name, client]) => new ProxmoxCluster(name, client),
        );
        httpRouter.use(
          await createRouter({
            clusters,
          }),
        );
      },
    });
  },
});
