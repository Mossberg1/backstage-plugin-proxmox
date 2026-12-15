import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';

import { PROXMOX_GUEST_ANNOTATION } from './annotation';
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

export const entityContent = EntityContentBlueprint.make({
  name: 'proxmox',
  params: {
    path: '/proxmox',
    title: 'Proxmox',
    filter: {
      [`metadata.annotations.${PROXMOX_GUEST_ANNOTATION}`]: { $exists: true },
    },
    loader: () =>
      import('./components/EntityProxmoxContent').then(m => (
        <m.EntityProxmoxContent />
      )),
  },
});

export const proxmoxFrontendPlugin = createFrontendPlugin({
  pluginId: 'proxmox-frontend',
  extensions: [page, entityContent],
  routes: {
    root: rootRouteRef,
  },
});
