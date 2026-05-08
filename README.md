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
```

To start the app for development, run:

```sh
yarn install
yarn start
```
