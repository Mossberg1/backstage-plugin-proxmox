# Development

This repository holds the plugins and a Backstage app to run them in.

## Setup

Create a `.env` file in the root directory with the following variables:

```
PROXMOX_HOST=
PROXMOX_PORT=
PROXMOX_USER=
PROXMOX_REALM=
PROXMOX_TOKEN=
PROXMOX_TOKEN_ID=
# Optional: set to true to skip TLS verification
PROXMOX_ALLOW_INSECURE=
```

These fill the single `default` cluster in `app-config.yaml`. See the [backend README](plugins/proxmox-backend/README.md#configure) to add more clusters.

Start the app and backend:

```sh
yarn install
yarn start
```

[`examples/proxmox.local.yaml`](examples/proxmox.local.yaml) has example entities, including a few broken ones, so the error states show up too.

## Checks

```sh
yarn tsc
yarn test
yarn lint:all
yarn prettier:check
```
