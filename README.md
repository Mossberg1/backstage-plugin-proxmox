# Proxmox Backstage Plugin

A [Backstage](https://backstage.io) plugin for integrating [Proxmox](https://www.proxmox.com/en/) into your developer portal.

## Install

To install the plugins in backstage see the README.md file under the plugins directory.

## Development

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

These fill the single `default` cluster in `app-config.yaml`. To connect more clusters, add entries under `proxmox.clusters`, each with its own unique `name` (letters, digits, `_` and `-`):

```yaml
proxmox:
  clusters:
    - name: default
      # ...
    - name: lab
      host: ${PROXMOX_LAB_HOST}
      port: ${PROXMOX_LAB_PORT}
      user: ${PROXMOX_LAB_USER}
      realm: ${PROXMOX_LAB_REALM}
      tokenId: ${PROXMOX_LAB_TOKEN_ID}
      tokenSecret: ${PROXMOX_LAB_TOKEN}
```

### Self-signed certificates

Each cluster has two optional settings for self-signed certificates:

- `caCert`: a PEM certificate to trust for that cluster.
- `allowInsecure`: set to `true` to skip certificate verification for that cluster. Defaults to `false`.

To start the app for development, run:

```sh
yarn install
yarn start
```
