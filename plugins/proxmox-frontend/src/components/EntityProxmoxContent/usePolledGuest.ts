import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { ResponseError } from '@backstage/errors';
import useAsyncRetry from 'react-use/esm/useAsyncRetry';
import { AsyncState } from 'react-use/esm/useAsyncFn';
import useInterval from 'react-use/esm/useInterval';
import { GuestRef } from '../../annotation';

export const usePolledGuest = <T>(
  { cluster, vmid }: GuestRef,
  path: string,
  intervalMs: number,
): AsyncState<T> => {
  const { fetch } = useApi(coreApis.fetch);
  const state = useAsyncRetry(async (): Promise<T> => {
    const response = await fetch(
      `plugin://proxmox/guests/${encodeURIComponent(cluster)}/${vmid}${path}`,
    );
    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }
    return response.json();
  }, [fetch, cluster, vmid, path]);
  const { error, loading, retry } = state;
  const permanentError =
    ResponseError.is(error) && [400, 404].includes(error.response.status);
  useInterval(
    () => {
      if (!loading && !document.hidden) retry();
    },
    permanentError ? null : intervalMs,
  );
  return state;
};
