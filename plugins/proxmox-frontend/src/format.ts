import {
  ProxmoxGuest,
  ProxmoxRrdTimeframe,
} from '@internal/backstage-plugin-proxmox-common';

export const formatGuestType = (type: ProxmoxGuest['type']): string =>
  type === 'qemu' ? 'VM' : 'Container';

export const formatPercent = (ratio: number): string =>
  `${(ratio * 100).toFixed(1)}%`;

export const formatGiB = (bytes: number): string =>
  (bytes / 1024 ** 3).toFixed(1);

export const formatUptime = (seconds: number): string => {
  if (!seconds) return '-';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const formatRrdTime = (
  time: number,
  timeframe: ProxmoxRrdTimeframe,
): string => {
  const date = new Date(time * 1000);
  return timeframe === 'week'
    ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : date.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      });
};
