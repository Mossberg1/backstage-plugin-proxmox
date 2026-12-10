import { createBackend } from '@backstage/backend-defaults';
import { mockServices } from '@backstage/backend-test-utils';

// Minimal backend for developing this plugin on its own: `yarn start` in this package.
// It reads `proxmox.clusters` from the root app-config.yaml.
const backend = createBackend();

// Mock auth so you can call the API without a token, e.g.:
//   curl http://localhost:7007/api/proxmox/...
backend.add(mockServices.auth.factory());
backend.add(mockServices.httpAuth.factory());

backend.add(import('../src'));

backend.start();
