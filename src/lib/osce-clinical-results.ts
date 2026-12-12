import type { OsceStation, OsceVariant } from './osce';

export type ClinicalResult = { label: string; content: string; source: 'descrição textual educacional' | 'medida simulada' | 'registro do estudante' };

export function getClinicalResult(station: OsceStation, variant: OsceVariant | undefined, actionId: string): ClinicalResult | undefined {
  if (actionId === 'reading') return undefined;
  if (actionId === 'measure' && !variant?.physicalFindings?.reading) return undefined;
  const findingKey = actionId === 'measure' ? 'reading' : actionId;
  const direct = variant?.physicalFindings?.[findingKey];
  if (direct && !/^(?:nenhum achado|não há|não foi realizado|valores não fornecidos|não existe)/i.test(direct.trim())) {
    const isMeasurement = ['measure', 'weigh', 'height', 'orthostatic', 'vitals'].includes(actionId);
    return { label: station.actions.find((action) => action.id === actionId)?.label ?? actionId, content: direct, source: isMeasurement ? 'medida simulada' : 'descrição textual educacional' };
  }
  if (actionId === 'viewer' && (variant?.examResult || variant?.finding)) {
    const content = variant.examResult ?? variant.finding!;
    if (/^(?:nenhum achado|não há|não foi realizado|valores não fornecidos|não existe)/i.test(content.trim())) return undefined;
    return { label: 'Resultado do exame', content, source: 'descrição textual educacional' };
  }
  return undefined;
}
