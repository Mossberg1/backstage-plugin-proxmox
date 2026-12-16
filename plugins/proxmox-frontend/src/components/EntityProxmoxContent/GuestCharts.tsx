import { ReactNode, useState } from 'react';
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Grid,
  Skeleton,
  Text,
  ToggleButton,
  ToggleButtonGroup,
} from '@backstage/ui';
import {
  isProxmoxRrdTimeframe,
  PROXMOX_RRD_TIMEFRAMES,
  ProxmoxRrdPoint,
  ProxmoxRrdTimeframe,
} from '@internal/backstage-plugin-proxmox-common';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GuestRef } from '../../annotation';
import { formatGiB, formatPercent, formatRrdTime } from '../../format';
import { usePolledGuest } from './usePolledGuest';

export const RRD_POLL_INTERVAL_MS = 60_000;

const CHART_HEIGHT = 240;
const AXIS_STROKE = 'var(--bui-fg-secondary)';
const LINE_PROPS = { dot: false, isAnimationActive: false } as const;

const formatGiBTick = (bytes: number): string => `${formatGiB(bytes)} GiB`;

const ChartCard = ({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: ReactNode;
}) => (
  <Card>
    <CardHeader>
      <Text as="h3" variant="title-x-small" color="secondary">
        {title}
      </Text>
    </CardHeader>
    <CardBody>
      {empty ? (
        <Text color="secondary">No usage data for this period</Text>
      ) : (
        <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
          {children}
        </ResponsiveContainer>
      )}
    </CardBody>
  </Card>
);

export const GuestCharts = (guest: GuestRef) => {
  const [timeframe, setTimeframe] = useState<ProxmoxRrdTimeframe>('hour');
  const { value, error } = usePolledGuest<ProxmoxRrdPoint[]>(
    guest,
    `/rrd?timeframe=${timeframe}`,
    RRD_POLL_INTERVAL_MS,
  );

  const tickFormatter = (time: number): string =>
    formatRrdTime(time, timeframe);
  const xAxis = (
    <XAxis
      dataKey="time"
      tickFormatter={tickFormatter}
      minTickGap={32}
      stroke={AXIS_STROKE}
    />
  );
  const tooltip = (
    <Tooltip labelFormatter={label => tickFormatter(Number(label))} />
  );

  return (
    <Flex direction="column" gap="4">
      <Flex align="center" justify="between" gap="2">
        <Text as="h3" variant="title-small">
          Usage history
        </Text>
        <ToggleButtonGroup
          aria-label="Timeframe"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[timeframe]}
          onSelectionChange={keys => {
            const [key] = keys;
            if (isProxmoxRrdTimeframe(key)) setTimeframe(key);
          }}
        >
          {PROXMOX_RRD_TIMEFRAMES.map(option => (
            <ToggleButton key={option} id={option}>
              {option}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Flex>
      {error ? (
        <Alert
          status="danger"
          title="Could not load usage history"
          description={error.message}
        />
      ) : (
        <Grid.Root
          columns={{ initial: '1', md: '2' }}
          gap="4"
          aria-busy={!value}
        >
          {value ? (
            <>
              <ChartCard
                title="CPU history"
                empty={!value.some(point => point.cpu !== undefined)}
              >
                <LineChart data={value}>
                  {xAxis}
                  <YAxis
                    domain={[0, 1]}
                    tickFormatter={formatPercent}
                    stroke={AXIS_STROKE}
                  />
                  {tooltip}
                  <Line
                    {...LINE_PROPS}
                    name="CPU"
                    dataKey="cpu"
                    stroke="var(--bui-fg-info)"
                  />
                </LineChart>
              </ChartCard>
              <ChartCard
                title="RAM history"
                empty={!value.some(point => point.mem !== undefined)}
              >
                <LineChart data={value}>
                  {xAxis}
                  <YAxis tickFormatter={formatGiBTick} stroke={AXIS_STROKE} />
                  {tooltip}
                  <Line
                    {...LINE_PROPS}
                    name="Used"
                    dataKey="mem"
                    stroke="var(--bui-fg-info)"
                  />
                  <Line
                    {...LINE_PROPS}
                    name="Total"
                    dataKey="maxmem"
                    stroke={AXIS_STROKE}
                    strokeDasharray="4 4"
                  />
                </LineChart>
              </ChartCard>
            </>
          ) : (
            [0, 1].map(i => (
              <Skeleton key={i} width="100%" height={CHART_HEIGHT} />
            ))
          )}
        </Grid.Root>
      )}
    </Flex>
  );
};
