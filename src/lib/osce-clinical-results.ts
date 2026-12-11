import type { OsceStation, OsceVariant } from './osce';

export type ClinicalResult = { label: string; content: string; source: 'descrição textual educacional' | 'medida simulada' };

export function getClinicalResult(station: OsceStation, variant: OsceVariant | undefined, actionId: string): ClinicalResult | undefined {
  const direct = variant?.physicalFindings?.[actionId];
  if (direct) {
    const isMeasurement = ['reading', 'weigh', 'height', 'orthostatic', 'vitals'].includes(actionId);
    return { label: station.actions.find((action) => action.id === actionId)?.label ?? actionId, content: direct, source: isMeasurement ? 'medida simulada' : 'descrição textual educacional' };
  }
  if ((actionId === 'viewer' || actionId === 'tests' || actionId === 'coffee') && (variant?.examResult || variant?.finding)) {
    return { label: 'Resultado do exame', content: variant.examResult ?? variant.finding!, source: 'descrição textual educacional' };
  }
  return undefined;
}
