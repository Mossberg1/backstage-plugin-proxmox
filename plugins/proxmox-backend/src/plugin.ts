import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './router';
import { createProxmoxClients } from './api/createProxmoxClients';

/**
 * proxmoxPlugin backend plugin
 *
 * @public
 */
export const proxmoxPlugin = createBackendPlugin({
  pluginId: 'proxmox',
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        httpRouter: coreServices.httpRouter,
      },
      async init({ config, httpRouter }) {
        const clients = createProxmoxClients(config);
        httpRouter.use(
          await createRouter({
            clients,
          }),
        );
      },
    });
  },
});
