import { useSyncExternalStore } from 'react';
import { cloud } from './cloud';

export function useCloudStatus() {
  return useSyncExternalStore(cloud.subscribe, cloud.getStatus);
}
