import { act, screen } from '@testing-library/react';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import { Entity } from '@backstage/catalog-model';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  registerMswTestHooks,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { ProxmoxGuestStatus } from '@internal/backstage-plugin-proxmox-common';
import { PROXMOX_GUEST_ANNOTATION } from '../../annotation';
import { EntityProxmoxContent, POLL_INTERVAL_MS } from './EntityProxmoxContent';

const ENTITY_NAME = 'example-service';
const GUEST_CLUSTER = 'prod';
const GUEST_VMID = 104;
const GUEST_ANNOTATION = `${GUEST_CLUSTER}/${GUEST_VMID}`;
const MALFORMED_ANNOTATION = `${GUEST_CLUSTER}-${GUEST_VMID}`;
const GUEST_URL = `*/api/proxmox/guests/${GUEST_ANNOTATION}`;
const RRD_URL = `${GUEST_URL}/rrd`;

const STATUS: ProxmoxGuestStatus = {
  node: 'pve1',
  name: 'example-guest',
  type: 'qemu',
  status: 'running',
  cpu: 0.123,
  cpus: 4,
  mem: 1024 ** 3,
  maxmem: 4 * 1024 ** 3,
  maxdisk: 32 * 1024 ** 3,
  uptime: 3 * 86400 + 4 * 3600,
};

const GUEST_SUMMARY = `Guest ${GUEST_VMID} in cluster ${GUEST_CLUSTER}, on node ${STATUS.node}`;

const NOT_FOUND_BODY = {
  error: {
    name: 'NotFoundError',
    message: `Guest ${GUEST_VMID} not found`,
  },
};

function createEntity(annotation?: string, name: string = ENTITY_NAME): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name,
      annotations: annotation
        ? { [PROXMOX_GUEST_ANNOTATION]: annotation }
        : undefined,
    },
  };
}

async function renderContent(annotation?: string): Promise<void> {
  await renderInTestApp(
    <EntityProvider entity={createEntity(annotation)}>
      <EntityProxmoxContent />
    </EntityProvider>,
  );
}

describe('EntityProxmoxContent', () => {
  const server = setupServer(
    rest.get(RRD_URL, (_, res, ctx) => res(ctx.json([]))),
  );
  registerMswTestHooks(server);
  afterEach(() => jest.useRealTimers());

  const respondWith = (status: number, body: object): jest.Mock => {
    const handler = jest.fn();
    server.use(
      rest.get(GUEST_URL, (_, res, ctx) => {
        handler();
        return res(ctx.status(status), ctx.json(body));
      }),
    );
    return handler;
  };

  it('shows the guest status', async () => {
    respondWith(200, STATUS);

    await renderContent(GUEST_ANNOTATION);

    expect(await screen.findByText(STATUS.name)).toBeInTheDocument();
    expect(screen.getByText('VM')).toBeInTheDocument();
    expect(screen.getByText(STATUS.status)).toBeInTheDocument();
    expect(screen.getByText(`${GUEST_SUMMARY}, up 3d 4h`)).toBeInTheDocument();
    expect(screen.getByText('12.3%')).toBeInTheDocument();
    expect(screen.getByText('of 4 cores')).toBeInTheDocument();
    expect(screen.getByText('1.0 GiB')).toBeInTheDocument();
    expect(screen.getByText('of 4.0 GiB')).toBeInTheDocument();
    expect(screen.getByText('32.0 GiB')).toBeInTheDocument();
    expect(
      screen.getByText('allocated, usage not reported'),
    ).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'CPU usage' })).toHaveAttribute(
      'aria-valuenow',
      '12',
    );
    expect(screen.getByRole('meter', { name: 'RAM usage' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
    expect(
      screen.queryByRole('meter', { name: 'Disk usage' }),
    ).not.toBeInTheDocument();
  });

  it('leaves out uptime for a stopped guest', async () => {
    respondWith(200, { ...STATUS, status: 'stopped', uptime: 0 });

    await renderContent(GUEST_ANNOTATION);

    expect(await screen.findByText(GUEST_SUMMARY)).toBeInTheDocument();
  });

  it('polls for the current usage', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    respondWith(200, STATUS);
    await renderContent(GUEST_ANNOTATION);
    expect(await screen.findByText('12.3%')).toBeInTheDocument();

    respondWith(200, { ...STATUS, cpu: 0.5 });
    act(() => {
      jest.advanceTimersByTime(POLL_INTERVAL_MS);
    });

    expect(await screen.findByText('50.0%')).toBeInTheDocument();
    expect(screen.queryByText('12.3%')).not.toBeInTheDocument();
  });

  it('stops polling once the guest is not found', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const handler = respondWith(404, NOT_FOUND_BODY);
    await renderContent(GUEST_ANNOTATION);
    expect(await screen.findByText('Guest not found')).toBeInTheDocument();

    for (let i = 0; i < 3; i++) {
      await act(async () => {
        jest.advanceTimersByTime(POLL_INTERVAL_MS);
      });
      await screen.findByText('Guest not found');
    }

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('shows disk usage when Proxmox reports it', async () => {
    respondWith(200, { ...STATUS, disk: 8 * 1024 ** 3 });

    await renderContent(GUEST_ANNOTATION);

    expect(await screen.findByText('8.0 GiB')).toBeInTheDocument();
    expect(screen.getByText('of 32.0 GiB')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Disk usage' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
  });

  it.each([
    [0.5, 'var(--bui-bg-solid)'],
    [0.85, 'var(--bui-fg-warning)'],
    [0.95, 'var(--bui-fg-danger)'],
  ])('colours %d RAM usage with %s', async (ratio, expected) => {
    respondWith(200, { ...STATUS, mem: ratio * STATUS.maxmem });

    await renderContent(GUEST_ANNOTATION);

    const meter = await screen.findByRole('meter', { name: 'RAM usage' });
    expect((meter.firstElementChild as HTMLElement).style.background).toBe(
      expected,
    );
  });

  it('caps the usage bar at 100', async () => {
    respondWith(200, { ...STATUS, mem: 5 * 1024 ** 3 });

    await renderContent(GUEST_ANNOTATION);

    expect(
      await screen.findByRole('meter', { name: 'RAM usage' }),
    ).toHaveAttribute('aria-valuenow', '100');
  });

  it('explains a missing annotation', async () => {
    await renderContent();

    expect(
      await screen.findByText(`Add the ${PROXMOX_GUEST_ANNOTATION} annotation`),
    ).toBeInTheDocument();
  });

  it('rejects a malformed annotation without calling the backend', async () => {
    const handler = respondWith(200, STATUS);

    await renderContent(MALFORMED_ANNOTATION);

    expect(
      await screen.findByText(`Invalid ${PROXMOX_GUEST_ANNOTATION} annotation`),
    ).toBeInTheDocument();
    expect(handler).not.toHaveBeenCalled();
  });

  it('says when the guest is not found', async () => {
    respondWith(404, NOT_FOUND_BODY);

    await renderContent(GUEST_ANNOTATION);

    expect(await screen.findByText('Guest not found')).toBeInTheDocument();
  });

  it('shows an error when the request fails', async () => {
    respondWith(500, { message: 'Internal Server Error' });

    await renderContent(GUEST_ANNOTATION);

    expect(await screen.findByText('Could not load guest')).toBeInTheDocument();
    expect(screen.queryByText(STATUS.status)).not.toBeInTheDocument();
  });
});
