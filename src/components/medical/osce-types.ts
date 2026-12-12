import type { OsceMode } from '@/lib/osce';

export type Log = { actionId: string; status: 'done' | 'partial' | 'wrong' | 'skipped' | 'na'; note?: string };
export type Attempt = { id: string; station_id?: string; station_title: string; mode: OsceMode; score: number; duration_seconds: number; created_at: string; action_log?: { action_id: string; label: string; status: Log['status']; note?: string | null; clinical_result?: string | null }[] };
export type Competency = { category: string; score: number | null };

export const statusLabels = { done: 'Realizado corretamente', partial: 'Realizado parcialmente', wrong: 'Realizado incorretamente', skipped: 'Não realizado', na: 'Não aplicável' } as const;

export const formatClock = (total: number) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
