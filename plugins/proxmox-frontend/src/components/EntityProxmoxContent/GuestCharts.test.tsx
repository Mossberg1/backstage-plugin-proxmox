import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import {
  registerMswTestHooks,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { ProxmoxRrdPoint } from '@internal/backstage-plugin-proxmox-common';
import { GuestCharts, RRD_POLL_INTERVAL_MS } from './GuestCharts';
import { POLL_INTERVAL_MS } from './EntityProxmoxContent';

const GUEST_CLUSTER = 'prod';
const GUEST_VMID = '104';
const RRD_URL = `*/api/proxmox/guests/${GUEST_CLUSTER}/${GUEST_VMID}/rrd`;
const EMPTY_MESSAGE = 'No usage data for this period';

const POINTS: ProxmoxRrdPoint[] = [
  { time: 1_700_000_000, cpu: 0.1, mem: 1024 ** 3, maxmem: 4 * 1024 ** 3 },
  { time: 1_700_000_060, cpu: 0.2, mem: 2 * 1024 ** 3, maxmem: 4 * 1024 ** 3 },
];

const STOPPED_POINTS: ProxmoxRrdPoint[] = [
  { time: 1_700_000_000 },
  { time: 1_700_000_060 },
];

const server = setupServer();

function respondWith(
  status: number,
  body: object,
  url: string = RRD_URL,
): jest.Mock {
  const handler = jest.fn();
  server.use(
    rest.get(url, (req, res, ctx) => {
      handler(req.url.searchParams.get('timeframe'));
      return res(ctx.status(status), ctx.json(body));
    }),
  );
  return handler;
}

async function renderCharts(
  cluster: string = GUEST_CLUSTER,
  vmid: string = GUEST_VMID,
): Promise<void> {
  await renderInTestApp(<GuestCharts cluster={cluster} vmid={vmid} />);
}

describe('GuestCharts', () => {
  registerMswTestHooks(server);
  afterEach(() => jest.useRealTimers());

  it('shows CPU and RAM history for the last hour', async () => {
    const handler = respondWith(200, POINTS);

    await renderCharts();

    expect(await screen.findByText('CPU history')).toBeInTheDocument();
    expect(screen.getByText('RAM history')).toBeInTheDocument();
    expect(screen.queryByText(EMPTY_MESSAGE)).not.toBeInTheDocument();
    expect(handler).toHaveBeenCalledWith('hour');
  });

  it('loads the selected timeframe without showing the previous one', async () => {
    let releaseWeek = (): void => {};
    const weekReleased = new Promise<void>(resolve => {
      releaseWeek = resolve;
    });
    const handler = jest.fn();
    server.use(
      rest.get(RRD_URL, async (req, res, ctx) => {
        const timeframe = req.url.searchParams.get('timeframe');
        handler(timeframe);
        if (timeframe === 'week') await weekReleased;
        return res(ctx.json(POINTS));
      }),
    );
    await renderCharts();
    await screen.findByText('CPU history');

    await userEvent.click(screen.getByRole('radio', { name: 'week' }));

    await waitFor(() => expect(handler).toHaveBeenLastCalledWith('week'));
    expect(screen.getByRole('radio', { name: 'week' })).toBeChecked();
    expect(screen.queryByText('CPU history')).not.toBeInTheDocument();

    releaseWeek();

    expect(await screen.findByText('CPU history')).toBeInTheDocument();
  });

  it('polls less often than the live status', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const handler = respondWith(200, POINTS);
    await renderCharts();
    await screen.findByText('CPU history');

    await act(async () => {
      jest.advanceTimersByTime(POLL_INTERVAL_MS);
    });
    expect(handler).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(RRD_POLL_INTERVAL_MS - POLL_INTERVAL_MS);
    });
    await screen.findByText('CPU history');
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['no points', []],
    ['points without usage', STOPPED_POINTS],
  ])('says when there is no data for %s', async (_, body) => {
    respondWith(200, body);

    await renderCharts();

    expect(await screen.findAllByText(EMPTY_MESSAGE)).toHaveLength(2);
  });

  it('shows an error when the request fails', async () => {
    respondWith(500, { message: 'Internal Server Error' });

    await renderCharts();

    expect(
      await screen.findByText('Could not load usage history'),
    ).toBeInTheDocument();
  });
});
