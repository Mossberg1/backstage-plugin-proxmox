import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';

import { ProxmoxIcon } from './ProxmoxIcon';
import { rootRouteRef } from './routes';

export const page = PageBlueprint.make({
  params: {
    path: '/proxmox',
    title: 'Proxmox',
    icon: <ProxmoxIcon />,
    routeRef: rootRouteRef,
    loader: () =>
      import('./components/ProxmoxPage').then(m => <m.ProxmoxPage />),
  },
});

export const proxmoxFrontendPlugin = createFrontendPlugin({
  pluginId: 'proxmox-frontend',
  extensions: [page],
  routes: {
    root: rootRouteRef,
  },
});
