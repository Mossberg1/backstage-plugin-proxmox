import { isValidVmid } from '@internal/backstage-plugin-proxmox-common';

export const PROXMOX_GUEST_ANNOTATION = 'proxmox.com/guest';

export type GuestRef = { cluster: string; vmid: string };

export const parseGuestAnnotation = (value: string): GuestRef | undefined => {
  const [cluster, vmid, ...rest] = value.trim().split('/');
  return cluster && vmid && !rest.length && isValidVmid(vmid)
    ? { cluster, vmid }
    : undefined;
};
