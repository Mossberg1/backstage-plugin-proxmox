# Proxmox frontend plugin

- A **Proxmox** tab on catalog entities shows the live status of a VM or container, with CPU and RAM history charts.
- A **Proxmox** page at `/proxmox` lists every guest across all clusters.

It needs the [backend plugin](../proxmox-backend/README.md).

## Install

From your Backstage root directory:

```bash
yarn --cwd packages/app add @internal/backstage-plugin-proxmox-frontend
```

If your `app-config.yaml` has `packages: all` under `app:`, you are done. Otherwise, add it to `features` in `packages/app/src/App.tsx`:

```ts
import proxmoxPlugin from '@internal/backstage-plugin-proxmox-frontend';

export default createApp({
  features: [proxmoxPlugin],
});
```

## Annotate an entity

Point an entity at its guest with `<cluster name>/<vmid>`. The cluster name is a `name` from the [backend config](../proxmox-backend/README.md#configure).

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: my-service
  annotations:
    proxmox.com/guest: default/100
spec:
  type: service
  lifecycle: production
  owner: my-team
```

The Proxmox tab only shows on entities that have the annotation. If something is wrong, the tab tells you:

| Problem                     | The tab shows                            |
| --------------------------- | ---------------------------------------- |
| Value is not `cluster/vmid` | "Invalid proxmox.com/guest annotation"   |
| Cluster is not in config    | "Could not load guest" (400 Bad Request) |
| VMID does not exist         | "Guest not found"                        |

## Development

Start the plugin on its own with `yarn start` in this directory, or start the whole app from the root. See [DEVELOPMENT.md](../../DEVELOPMENT.md).
