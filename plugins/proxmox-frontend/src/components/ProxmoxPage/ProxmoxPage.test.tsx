import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import {
  registerMswTestHooks,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { ProxmoxGuest } from '@internal/backstage-plugin-proxmox-common';
import { ProxmoxPage } from './ProxmoxPage';

const vm: ProxmoxGuest = {
  cluster: 'prod',
  node: 'pve1',
  vmid: 100,
  name: 'web-vm',
  type: 'qemu',
  status: 'running',
  cpu: 0.123,
  mem: 1024 ** 3,
  maxmem: 4 * 1024 ** 3,
  uptime: 3 * 86400 + 4 * 3600,
};

const container: ProxmoxGuest = {
  ...vm,
  vmid: 101,
  name: 'db-ct',
  type: 'lxc',
  status: 'stopped',
  cpu: 0,
  uptime: 0,
};

describe('ProxmoxPage', () => {
  const server = setupServer();
  registerMswTestHooks(server);

  const respondWith = (status: number, body: object) =>
    server.use(
      rest.get('*/api/proxmox/guests', (_, res, ctx) =>
        res(ctx.status(status), ctx.json(body)),
      ),
    );

  it('lists VMs and containers together and filters by search', async () => {
    respondWith(200, { guests: [vm, container], errors: [] });

    await renderInTestApp(<ProxmoxPage />);

    expect(await screen.findByText('web-vm')).toBeInTheDocument();
    expect(screen.getByText('db-ct')).toBeInTheDocument();
    expect(screen.getByText('VM')).toBeInTheDocument();
    expect(screen.getByText('Container')).toBeInTheDocument();
    expect(screen.getByText('12.3%')).toBeInTheDocument();
    expect(screen.getByText('3d 4h')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'container');

    expect(screen.queryByText('web-vm')).not.toBeInTheDocument();
    expect(screen.getByText('db-ct')).toBeInTheDocument();
  });

  it('pages through guests 20 at a time', async () => {
    const guests = Array.from({ length: 25 }, (_, i) => ({
      ...vm,
      vmid: 100 + i,
      name: `guest-${String(i).padStart(2, '0')}`,
    }));
    respondWith(200, { guests, errors: [] });

    await renderInTestApp(<ProxmoxPage />);

    expect(await screen.findByText('guest-00')).toBeInTheDocument();
    expect(screen.getByText('guest-19')).toBeInTheDocument();
    expect(screen.queryByText('guest-20')).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Next table page'));

    expect(screen.getByText('guest-24')).toBeInTheDocument();
    expect(screen.queryByText('guest-00')).not.toBeInTheDocument();
  });

  it('warns about clusters that failed', async () => {
    respondWith(200, {
      guests: [vm],
      errors: [{ cluster: 'lab', message: 'connect ECONNREFUSED' }],
    });

    await renderInTestApp(<ProxmoxPage />);

    expect(await screen.findByText('web-vm')).toBeInTheDocument();
    expect(screen.getByText('Cluster lab failed')).toBeInTheDocument();
    expect(screen.getByText('connect ECONNREFUSED')).toBeInTheDocument();
  });

  it('shows an empty state when there are no guests', async () => {
    respondWith(200, { guests: [], errors: [] });

    await renderInTestApp(<ProxmoxPage />);

    expect(await screen.findByText('No guests found')).toBeInTheDocument();
  });

  it('shows an error when the request fails', async () => {
    respondWith(500, { message: 'Internal Server Error' });

    await renderInTestApp(<ProxmoxPage />);

    expect(
      await screen.findByText('Could not load guests'),
    ).toBeInTheDocument();
    expect(screen.queryByText('No guests found')).not.toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });
});
