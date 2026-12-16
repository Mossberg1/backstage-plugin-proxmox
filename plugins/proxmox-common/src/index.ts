/**
 * Types shared by the Proxmox frontend and backend plugins.
 *
 * @packageDocumentation
 */

export type ProxmoxGuest = {
  cluster: string;
  node: string;
  vmid: number;
  name: string;
  type: 'qemu' | 'lxc';
  status: string;
  cpu: number;
  mem: number;
  maxmem: number;
  uptime: number;
};

export type ProxmoxGuestStatus = Omit<ProxmoxGuest, 'cluster' | 'vmid'> & {
  cpus: number;
  disk?: number;
  maxdisk: number;
};

export const isValidVmid = (value: string): boolean => /^[1-9]\d*$/.test(value);

export const PROXMOX_RRD_TIMEFRAMES = ['hour', 'day', 'week'] as const;

export type ProxmoxRrdTimeframe = (typeof PROXMOX_RRD_TIMEFRAMES)[number];

export const isProxmoxRrdTimeframe = (
  value: unknown,
): value is ProxmoxRrdTimeframe =>
  (PROXMOX_RRD_TIMEFRAMES as readonly unknown[]).includes(value);

export type ProxmoxRrdPoint = {
  time: number;
  cpu?: number;
  mem?: number;
  maxmem?: number;
};

export type ProxmoxGuestsResponse = {
  guests: ProxmoxGuest[];
  errors: { cluster: string; message: string }[];
};
