import { useSyncExternalStore } from 'react';
import { cloud } from './cloud';

/** Whether the account gets streak emails; null while that isn't known. */
export function useStreakEmails() {
  return useSyncExternalStore(cloud.subscribe, cloud.getStreakEmails);
}

export function useCloudStatus() {
  return useSyncExternalStore(cloud.subscribe, cloud.getStatus);
}
