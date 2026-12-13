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

export function isOsceAnswerCorrect(stationId: string, actionId: string, answer: string, expected: string | undefined) {
  if (!expected || answer.trim() === expected) return true;
  const normalized = answer.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (stationId === 'volvo' && /(?:^|[.;]\s*)(?:nao\b|sem\b|descarto\b|excluo\b)|\b(?:descartad\w*|excluid\w*|nao e)\b/.test(normalized)) return false;
  if (stationId === 'volvo' && actionId === 'syndromic_diagnosis') {
    return /abdome agudo obstrutiv/.test(normalized) || /sindrome obstrutiv/.test(normalized) || /obstrucao (?:mecanica )?(?:intestinal|colonic[ao]|do (?:intestino|colon))/.test(normalized);
  }
  if (stationId === 'volvo' && actionId === 'etiologic_diagnosis') {
    return ((/volvo/.test(normalized) || /volvul[oa]/.test(normalized)) && /sigmoid/.test(normalized)) || (/torcao/.test(normalized) && /sigmoid/.test(normalized));
  }
  return false;
}

export function canCompleteOsceAction(stationId: string, actionId: string, logs: Log[]) {
  const completed = (id: string) => logs.some((entry) => entry.actionId === id && entry.status === 'done');
  if (stationId === 'preventivo' && actionId === 'speculum') return completed('hands') && completed('explain') && completed('materials') && completed('position');
  if (stationId === 'preventivo' && actionId === 'collect') return completed('speculum');
  if (stationId === 'preventivo' && actionId === 'sample') return completed('collect');
  if (stationId === 'preventivo' && actionId === 'remove_speculum') return completed('collect');
  if (stationId === 'pressao' && actionId === 'measure') return completed('identify') && completed('interference') && completed('position') && completed('cuff');
  if (stationId === 'pressao' && actionId === 'reading') return completed('measure');
  if (stationId === 'sutura' && actionId === 'stitch1') return completed('indication') && completed('consent') && completed('clean') && completed('tools');
  if (stationId === 'sutura' && actionId === 'stitch2') return completed('stitch1');
  if (stationId === 'imc' && actionId === 'calculate') return completed('weigh') && completed('height');
  if (stationId === 'volvo' && actionId === 'inspection') return completed('hands');
  if (stationId === 'volvo' && actionId === 'auscultation') return completed('inspection');
  if (stationId === 'volvo' && actionId === 'percussion') return completed('auscultation');
  if (stationId === 'volvo' && actionId === 'superficial_palpation') return completed('percussion');
  if (stationId === 'volvo' && actionId === 'deep_palpation') return completed('superficial_palpation');
  if (stationId === 'volvo' && actionId === 'viewer') return completed('tests');
  if (stationId === 'volvo' && actionId === 'coffee') return completed('viewer');
  return true;
}
