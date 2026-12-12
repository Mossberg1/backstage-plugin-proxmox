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

export type ProxmoxGuestsResponse = {
  guests: ProxmoxGuest[];
  errors: { cluster: string; message: string }[];
};
