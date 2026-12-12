import { Progress } from '@backstage/core-components';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import {
  Alert,
  CellText,
  Container,
  Flex,
  Header,
  SearchField,
  Table,
  useTable,
  type ColumnConfig,
  type SortDescriptor,
} from '@backstage/ui';
import { ResponseError } from '@backstage/errors';
import {
  ProxmoxGuest,
  ProxmoxGuestsResponse,
} from '@internal/backstage-plugin-proxmox-common';
import useAsync from 'react-use/esm/useAsync';

type GuestRow = ProxmoxGuest & { id: string };

const typeLabel = (guest: GuestRow) =>
  guest.type === 'qemu' ? 'VM' : 'Container';

const formatGiB = (bytes: number) => (bytes / 1024 ** 3).toFixed(1);

const formatUptime = (seconds: number) => {
  if (!seconds) return '-';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const columns: ColumnConfig<GuestRow>[] = [
  {
    id: 'cluster',
    label: 'Cluster',
    isSortable: true,
    cell: g => <CellText title={g.cluster} />,
  },
  {
    id: 'node',
    label: 'Node',
    isSortable: true,
    cell: g => <CellText title={g.node} />,
  },
  {
    id: 'name',
    label: 'Name',
    isSortable: true,
    isRowHeader: true,
    cell: g => <CellText title={g.name} description={String(g.vmid)} />,
  },
  {
    id: 'type',
    label: 'Type',
    isSortable: true,
    cell: g => <CellText title={typeLabel(g)} />,
  },
  {
    id: 'status',
    label: 'Status',
    isSortable: true,
    cell: g => <CellText title={g.status} />,
  },
  {
    id: 'cpu',
    label: 'CPU',
    isSortable: true,
    cell: g => <CellText title={`${(g.cpu * 100).toFixed(1)}%`} />,
  },
  {
    id: 'mem',
    label: 'RAM',
    isSortable: true,
    cell: g => (
      <CellText title={`${formatGiB(g.mem)} / ${formatGiB(g.maxmem)} GiB`} />
    ),
  },
  {
    id: 'uptime',
    label: 'Uptime',
    isSortable: true,
    cell: g => <CellText title={formatUptime(g.uptime)} />,
  },
];

const paginationOptions = {
  type: 'page' as const,
  pageSizeOptions: [20, 50, 100],
};

const sortFn = (data: GuestRow[], { column, direction }: SortDescriptor) => {
  const key = column as keyof GuestRow;
  const sorted = [...data].sort((a, b) =>
    typeof a[key] === 'number'
      ? (a[key] as number) - (b[key] as number)
      : String(a[key]).localeCompare(String(b[key])),
  );
  return direction === 'descending' ? sorted.reverse() : sorted;
};

const searchFn = (data: GuestRow[], query: string) => {
  const needle = query.toLowerCase();
  return data.filter(g =>
    [g.cluster, g.node, g.name, typeLabel(g), g.status, String(g.vmid)]
      .join(' ')
      .toLowerCase()
      .includes(needle),
  );
};

export const ProxmoxPage = () => {
  const { fetch } = useApi(coreApis.fetch);
  const { value, loading, error } = useAsync(async () => {
    const response = await fetch('plugin://proxmox/guests');
    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }
    const body: ProxmoxGuestsResponse = await response.json();
    return {
      errors: body.errors,
      rows: body.guests.map(g => ({ ...g, id: `${g.cluster}/${g.vmid}` })),
    };
  }, [fetch]);

  const { tableProps, search } = useTable<GuestRow>({
    mode: 'complete',
    data: value?.rows,
    paginationOptions,
    initialSort: { column: 'name', direction: 'ascending' },
    sortFn,
    searchFn,
  });

  if (loading) {
    return <Progress />;
  }

  return (
    <>
      <Header title="Guests" />
      <Container>
        <Flex direction="column" gap="4">
          {error ? (
            <Alert
              status="danger"
              title="Could not load guests"
              description={error.message}
            />
          ) : (
            <>
              {value?.errors.map(e => (
                <Alert
                  key={e.cluster}
                  status="warning"
                  title={`Cluster ${e.cluster} failed`}
                  description={e.message}
                />
              ))}
              <SearchField
                aria-label="Search guests"
                placeholder="Search guests"
                value={search.value}
                onChange={search.onChange}
              />
              <Table
                columnConfig={columns}
                {...tableProps}
                emptyState="No guests found"
              />
            </>
          )}
        </Flex>
      </Container>
    </>
  );
};
