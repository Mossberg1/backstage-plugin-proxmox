# Proxmox Backstage Plugin

A [Backstage](https://backstage.io) plugin for [Proxmox VE](https://www.proxmox.com/en/).

- A **Proxmox** tab on catalog entities shows the live status of a VM or container, with CPU and RAM history charts.
- A **Proxmox** page lists every guest across all your clusters.

## Install

You need a Proxmox API token with read access, for example one with the `PVEAuditor` role.

### 1. Install the backend plugin

From your Backstage root directory:

```bash
yarn --cwd packages/backend add @internal/backstage-plugin-proxmox-backend
```

Then add it to `packages/backend/src/index.ts`:

```ts
backend.add(import('@internal/backstage-plugin-proxmox-backend'));
```

### 2. Install the frontend plugin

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

### 3. Add your cluster

Add this to `app-config.yaml`. Read the token secret from an environment variable, and never commit it.

```yaml
proxmox:
  clusters:
    - name: default
      host: pve.example.com
      port: 8006
      user: backstage
      realm: pve
      tokenId: backstage
      tokenSecret: ${PROXMOX_TOKEN}
```

To connect more clusters, add one entry per cluster, each with its own `name`.

For a self-signed certificate, add one of these to the cluster:

- `caCert`: the PEM certificate to trust.
- `allowInsecure: true`: skip the certificate check. Only use this for testing.

### 4. Annotate an entity

Point an entity at its guest with `<cluster name>/<vmid>`:

```yaml
metadata:
  annotations:
    proxmox.com/guest: default/100
```

The entity then gets a **Proxmox** tab. If the tab shows an error:

| The tab shows                            | Fix                                              |
| ---------------------------------------- | ------------------------------------------------ |
| "Invalid proxmox.com/guest annotation"   | Write the value as `<cluster name>/<vmid>`       |
| "Could not load guest" (400 Bad Request) | Use a cluster `name` from your `app-config.yaml` |
| "Guest not found"                        | Check the VMID in Proxmox                        |

## Packages

| Package                                                  | What it does                                               |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| [`proxmox-backend`](plugins/proxmox-backend/README.md)   | Talks to the Proxmox API, so the token stays on the server |
| [`proxmox-frontend`](plugins/proxmox-frontend/README.md) | The entity tab and the guests page                         |
| [`proxmox-common`](plugins/proxmox-common/README.md)     | Types shared by frontend and backend                       |

## Development

See [DEVELOPMENT.md](DEVELOPMENT.md).
