import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';

import { rootRouteRef } from './routes';

export const page = PageBlueprint.make({
  params: {
    path: '/proxmox-frontend',
    routeRef: rootRouteRef,
    loader: () =>
      import('./components/TodoPage').then(m => (
        <m.TodoPage />
      )),
  },
});

export const proxmoxFrontendPlugin = createFrontendPlugin({
  pluginId: 'proxmox-frontend',
  extensions: [page],
  routes: {
    root: rootRouteRef,
  }
});
