# Proxmox backend plugin

Talks to the Proxmox VE API for the [frontend plugin](../proxmox-frontend/README.md). The API token stays on the server.

## Install

From your Backstage root directory:

```bash
yarn --cwd packages/backend add @internal/backstage-plugin-proxmox-backend
```

Then add the plugin to your backend in `packages/backend/src/index.ts`:

```ts
const backend = createBackend();
// ...
backend.add(import('@internal/backstage-plugin-proxmox-backend'));
```

## API token

The plugin needs a Proxmox API token with read access, for example one with the built-in `PVEAuditor` role on `/`.

## Configure

Add your cluster to `app-config.yaml`. Read the secret from an environment variable, and never commit it.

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

| Key             | Description                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------- |
| `name`          | Your own name for the cluster. Letters, digits, `_` and `-`. Used in the entity annotation. |
| `host`, `port`  | Where the Proxmox API is. The port is usually `8006`.                                       |
| `user`, `realm` | The user that owns the token, for example `backstage` and `pve`.                            |
| `tokenId`       | The token's ID, for example `backstage`.                                                    |
| `tokenSecret`   | The token's secret.                                                                         |
| `caCert`        | Optional. A PEM certificate to trust, for self-signed certificates.                         |
| `allowInsecure` | Optional. `true` skips certificate checks. Defaults to `false`.                             |

### More clusters

Add one entry per cluster, each with a unique `name`:

```yaml
proxmox:
  clusters:
    - name: default
      # ...
    - name: lab
      host: ${PROXMOX_LAB_HOST}
      port: 8006
      user: backstage
      realm: pve
      tokenId: backstage
      tokenSecret: ${PROXMOX_LAB_TOKEN}
```

## Development

Start the plugin on its own with `yarn start` in this directory, or start the whole app from the root. See [DEVELOPMENT.md](../../DEVELOPMENT.md).
