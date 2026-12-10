# CLAUDE.md

Backstage app plus plugins that bring Proxmox into Backstage. Yarn 4 workspaces, Node 22/24, TypeScript.

## Commands

```sh
yarn install
yarn start          # app + backend (needs .env, see below)
yarn tsc            # typecheck
yarn test           # jest, changed files; `yarn test:all` for everything
yarn lint:all       # eslint; `yarn lint` = only changes since origin/main
yarn prettier:check
```

Run a single plugin: `yarn workspace @internal/backstage-plugin-proxmox-backend start` (same for `-frontend`).

## Layout

- `plugins/proxmox-backend`: `src/api/ProxmoxApiClient.ts` talks to the Proxmox API, and `src/router.ts` exposes it. It's registered in `packages/backend/src/index.ts`.
- `plugins/proxmox-frontend`: the UI. `TodoList`/`TodoPage` are leftover Backstage scaffolding. Replace them, don't build on them.
- `plugins/proxmox-common-common`: types shared by frontend and backend. The doubled `-common` in the name is a scaffolding accident.
- `packages/app`, `packages/backend`: the host Backstage app used for development.

## Config and secrets

`app-config.yaml` reads the `proxmox:` block from `PROXMOX_HOST`, `PROXMOX_PORT`, `PROXMOX_USER`, `PROXMOX_REALM`, `PROXMOX_TOKEN_ID` and `PROXMOX_TOKEN` in a root `.env` (gitignored). Never commit, log or hardcode the token, and mock the API in tests instead of hitting a real cluster.

## Working rules

Adapted from [andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills/blob/main/CLAUDE.md):

- State assumptions. If a request is ambiguous, say which reading you took.
- Write the minimum code that solves the task. No speculative features or single-use abstractions.
- Keep diffs surgical. Don't reformat or "improve" code you weren't asked to touch, and match the existing style.
- Make work verifiable. Reproduce a bug in a test before fixing it, and run `yarn tsc` and `yarn test` before calling something done.
