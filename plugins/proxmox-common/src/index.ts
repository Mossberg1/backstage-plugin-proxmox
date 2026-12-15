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

export type ProxmoxGuestStatus = {
  status: string;
  cpu: number;
  cpus: number;
  mem: number;
  maxmem: number;
  uptime: number;
};

export const PROXMOX_RRD_TIMEFRAMES = ['hour', 'day', 'week'] as const;

export type ProxmoxRrdTimeframe = (typeof PROXMOX_RRD_TIMEFRAMES)[number];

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
