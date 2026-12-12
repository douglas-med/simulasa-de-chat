import type { OsceStation, OsceVariant } from './osce';
import type { Log } from '@/components/medical/osce-types';

export function calculateOsceScore(station: OsceStation, variant: OsceVariant | undefined, logs: Log[]) {
  const applicable = station.actions.filter((item) => !variant?.nonApplicableActions?.includes(item.id) && logs.find((entry) => entry.actionId === item.id)?.status !== 'na');
  const max = applicable.reduce((sum, item) => sum + item.weight, 0);
  const earned = applicable.reduce((sum, item) => {
    const status = logs.find((entry) => entry.actionId === item.id)?.status;
    return sum + item.weight * (status === 'done' ? 1 : status === 'partial' ? 0.5 : 0);
  }, 0);
  return max ? Math.round((earned / max) * 100) : 0;
}
