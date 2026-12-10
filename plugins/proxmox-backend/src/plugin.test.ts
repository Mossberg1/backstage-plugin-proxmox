import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { proxmoxPlugin } from './plugin';

function cluster(name: string) {
  return {
    name,
    host: `${name}.example.com`,
    port: 8006,
    user: 'backstage',
    realm: 'pve',
    tokenId: 'reader',
    tokenSecret: 'secret',
  };
}

function startWithClusters(clusters: object[]) {
  return startTestBackend({
    features: [
      proxmoxPlugin,
      mockServices.rootConfig.factory({ data: { proxmox: { clusters } } }),
    ],
  });
}

describe('plugin', () => {
  test('starts with a valid cluster config', async () => {
    const backend = await startWithClusters([cluster('prod'), cluster('lab')]);
    await backend.stop();
  });

  test('refuses to start with a duplicate cluster name', async () => {
    await expect(
      startWithClusters([cluster('prod'), cluster('prod')]),
    ).rejects.toThrow('Duplicate Proxmox cluster name "prod"');
  });
});
