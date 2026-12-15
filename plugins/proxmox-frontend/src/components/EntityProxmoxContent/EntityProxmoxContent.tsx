import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { useEntity } from '@backstage/plugin-catalog-react';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Grid,
  Skeleton,
  Text,
} from '@backstage/ui';
import { ResponseError } from '@backstage/errors';
import { ProxmoxGuestStatus } from '@internal/backstage-plugin-proxmox-common';
import useAsyncRetry from 'react-use/esm/useAsyncRetry';
import useInterval from 'react-use/esm/useInterval';
import {
  GuestRef,
  PROXMOX_GUEST_ANNOTATION,
  parseGuestAnnotation,
} from '../../annotation';
import {
  formatGiB,
  formatGuestType,
  formatPercent,
  formatUptime,
} from '../../format';

export const POLL_INTERVAL_MS = 10_000;

const usageColor = (ratio: number): string => {
  if (ratio >= 0.9) return 'var(--bui-fg-danger)';
  if (ratio >= 0.75) return 'var(--bui-fg-warning)';
  return 'var(--bui-bg-solid)';
};

const UsageBar = ({ label, ratio }: { label: string; ratio: number }) => {
  const clamped = Math.min(Math.max(ratio, 0), 1);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      style={{
        height: 6,
        borderRadius: 'var(--bui-radius-full)',
        background: 'var(--bui-border-1)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${clamped * 100}%`,
          height: '100%',
          background: usageColor(clamped),
        }}
      />
    </div>
  );
};

const MetricCard = ({
  title,
  value,
  detail,
  ratio,
}: {
  title: string;
  value: string;
  detail: string;
  ratio?: number;
}) => (
  <Card>
    <CardHeader>
      <Text as="h3" variant="title-x-small" color="secondary">
        {title}
      </Text>
    </CardHeader>
    <CardBody>
      <Flex direction="column" gap="3">
        <Flex align="baseline" gap="2" style={{ flexWrap: 'wrap' }}>
          <Text variant="title-medium" style={{ whiteSpace: 'nowrap' }}>
            {value}
          </Text>
          <Text color="secondary">{detail}</Text>
        </Flex>
        {ratio !== undefined && (
          <UsageBar label={`${title} usage`} ratio={ratio} />
        )}
      </Flex>
    </CardBody>
  </Card>
);

const DiskCard = ({ disk, maxdisk }: ProxmoxGuestStatus) =>
  disk !== undefined ? (
    <MetricCard
      title="Disk"
      value={`${formatGiB(disk)} GiB`}
      detail={`of ${formatGiB(maxdisk)} GiB`}
      ratio={disk / maxdisk}
    />
  ) : (
    <MetricCard
      title="Disk"
      value={`${formatGiB(maxdisk)} GiB`}
      detail="allocated, usage not reported"
    />
  );

const GuestStatus = ({ cluster, vmid }: GuestRef) => {
  const { fetch } = useApi(coreApis.fetch);
  const { value, error, loading, retry } =
    useAsyncRetry(async (): Promise<ProxmoxGuestStatus> => {
      const response = await fetch(
        `plugin://proxmox/guests/${encodeURIComponent(cluster)}/${vmid}`,
      );
      if (!response.ok) {
        throw await ResponseError.fromResponse(response);
      }
      return response.json();
    }, [fetch, cluster, vmid]);
  const permanentError =
    ResponseError.is(error) && [400, 404].includes(error.response.status);
  useInterval(
    () => {
      if (!loading && !document.hidden) retry();
    },
    permanentError ? null : POLL_INTERVAL_MS,
  );

  if (error) {
    return ResponseError.is(error) && error.response.status === 404 ? (
      <Alert
        status="warning"
        title="Guest not found"
        description={`Cluster ${cluster} has no guest ${vmid}`}
      />
    ) : (
      <Alert
        status="danger"
        title="Could not load guest"
        description={error.message}
      />
    );
  }

  if (!value) {
    return (
      <Flex direction="column" gap="4" aria-busy="true">
        <Skeleton width={240} height={32} />
        <Grid.Root columns={{ initial: '1', md: '2', lg: '3' }} gap="4">
          {[0, 1, 2].map(i => (
            <Skeleton key={i} width="100%" height={128} />
          ))}
        </Grid.Root>
      </Flex>
    );
  }

  const running = value.status === 'running';

  return (
    <Flex direction="column" gap="4">
      <Flex direction="column" gap="1">
        <Flex align="center" gap="2">
          <Text as="h2" variant="title-medium">
            {value.name}
          </Text>
          <Badge>{formatGuestType(value.type)}</Badge>
          <Text weight="bold" color={running ? 'success' : 'secondary'}>
            {value.status}
          </Text>
        </Flex>
        <Text color="secondary">
          {`Guest ${vmid} in cluster ${cluster}, on node ${value.node}`}
          {running && `, up ${formatUptime(value.uptime)}`}
        </Text>
      </Flex>
      <Grid.Root columns={{ initial: '1', md: '2', lg: '3' }} gap="4">
        <MetricCard
          title="CPU"
          value={formatPercent(value.cpu)}
          detail={`of ${value.cpus} ${value.cpus === 1 ? 'core' : 'cores'}`}
          ratio={value.cpu}
        />
        <MetricCard
          title="RAM"
          value={`${formatGiB(value.mem)} GiB`}
          detail={`of ${formatGiB(value.maxmem)} GiB`}
          ratio={value.maxmem ? value.mem / value.maxmem : 0}
        />
        <DiskCard {...value} />
      </Grid.Root>
    </Flex>
  );
};

export const EntityProxmoxContent = () => {
  const { entity } = useEntity();
  const annotation = entity.metadata.annotations?.[PROXMOX_GUEST_ANNOTATION];

  if (!annotation) {
    return (
      <Alert
        status="info"
        title={`Add the ${PROXMOX_GUEST_ANNOTATION} annotation`}
        description="Set it to <cluster>/<vmid>, e.g. prod/104, to show this entity's Proxmox guest."
      />
    );
  }

  const guest = parseGuestAnnotation(annotation);
  if (!guest) {
    return (
      <Alert
        status="danger"
        title={`Invalid ${PROXMOX_GUEST_ANNOTATION} annotation`}
        description={`Expected <cluster>/<vmid>, e.g. prod/104, but got "${annotation}"`}
      />
    );
  }

  return <GuestStatus {...guest} />;
};
