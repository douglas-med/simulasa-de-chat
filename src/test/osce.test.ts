import { describe, expect, it } from 'vitest';
import { getClinicalResult } from '@/lib/osce-clinical-results';
import { calculateOsceScore, canCompleteOsceAction } from '@/lib/osce-attempt';
import { osceStations } from '@/lib/osce';
import { selectNextVariantIndex } from '@/lib/osce-variants';
import { buildEvaluatorContext, buildPatientContext } from '@/lib/osce-patient-context';

describe('OSCE stations', () => {
  it('provides the ten currently registered station themes', () => {
    expect(osceStations.map((station) => station.id)).toEqual([
      'preventivo', 'vaginose', 'birads', 'sutura', 'volvo', 'hernia', 'queda', 'psoriase', 'pressao', 'imc',
    ]);
  });

  it('contains the intended 48-variant distribution and unique action IDs per station', () => {
    const variants = osceStations.flatMap((station) => station.variants ?? []);
    expect(Object.fromEntries(osceStations.map((station) => [station.id, station.variants?.length ?? 0]))).toEqual({
      preventivo: 5, vaginose: 5, birads: 7, sutura: 5, volvo: 3, hernia: 3, queda: 5, psoriase: 5, pressao: 5, imc: 5,
    });
    expect(variants).toHaveLength(48);
    expect(osceStations.every((station) => new Set(station.actions.map((item) => item.id)).size === station.actions.length)).toBe(true);
    expect(osceStations.every((station) => new Set((station.variants ?? []).map((item) => item.label)).size === (station.variants ?? []).length)).toBe(true);
  });

  it('keeps all case variants marked provisional until clinical validation is documented', () => {
    expect(osceStations.flatMap((station) => station.variants ?? []).every((variant) => variant.validation === 'provisional')).toBe(true);
  });

  it('associates every variant finding key with an action in its own station', () => {
    for (const station of osceStations) {
      const actionIds = new Set(station.actions.map((item) => item.id));
      for (const variant of station.variants ?? []) {
        for (const key of Object.keys(variant.physicalFindings ?? {})) {
          expect(actionIds.has(key), `${station.id}/${variant.label}: ${key}`).toBe(true);
        }
      }
    }
  });

  it('declares only valid action IDs as non-applicable and provides conditional cases for prevention and suturing', () => {
    for (const station of osceStations) {
      const actionIds = new Set(station.actions.map((item) => item.id));
      for (const variant of station.variants ?? []) {
        expect((variant.nonApplicableActions ?? []).every((id) => actionIds.has(id)), `${station.id}/${variant.label}`).toBe(true);
      }
    }
    const preventive = osceStations.find((station) => station.id === 'preventivo')!;
    expect(preventive.variants?.some((variant) => variant.nonApplicableActions?.includes('remove_speculum'))).toBe(true);
    const suture = osceStations.find((station) => station.id === 'sutura')!;
    expect(suture.variants?.filter((variant) => variant.nonApplicableActions?.includes('stitch1'))).toHaveLength(2);
  });

  it('marks high-risk procedural omissions and emergency decisions as critical', () => {
    const preventive = osceStations.find((station) => station.id === 'preventivo');
    const suture = osceStations.find((station) => station.id === 'sutura');
    const hernia = osceStations.find((station) => station.id === 'hernia');
    expect(preventive?.actions.find((item) => item.id === 'remove_speculum')?.critical).toBe(true);
    expect(suture?.actions.find((item) => item.id === 'sharps')?.critical).toBe(true);
    expect(hernia?.actions.find((item) => item.id === 'plan')?.critical).toBe(true);
  });

  it('does not encode an unconditional antibiotic prescription for laceration repair', () => {
    const suture = osceStations.find((station) => station.id === 'sutura');
    expect(suture?.actions.find((item) => item.id === 'prescription')?.tip).toContain('não é obrigatório');
  });

  it('provides stable textual breast variants for BI-RADS 0 through 6', () => {
    const breast = osceStations.find((station) => station.id === 'birads');
    expect(breast?.variants?.map((variant) => variant.expectedClassification)).toEqual([
      'BI-RADS 1', 'BI-RADS 2', 'BI-RADS 3', 'BI-RADS 4', 'BI-RADS 5', 'BI-RADS 0', 'BI-RADS 6',
    ]);
    expect(breast?.variants?.every((variant) => Boolean(variant.patient && variant.age && variant.finding && variant.management))).toBe(true);
  });

  it('provides multiple substantive case variants for every existing station', () => {
    expect(osceStations.every((station) => (station.variants?.length ?? 0) >= 3)).toBe(true);
  });

  it('selects a least-used eligible case without immediately repeating and reports single-case limits', () => {
    expect(selectNextVariantIndex(4, [2, 1, 0, 0], 2, () => 0)).toBe(3);
    expect(selectNextVariantIndex(2, [0, 0], 0, () => 0)).toBe(1);
    expect(selectNextVariantIndex(1, [0], 0)).toBe(-1);
  });

  it('excludes non-applicable actions from the score denominator', () => {
    const station = osceStations.find((item) => item.id === 'sutura')!;
    const variant = station.variants?.find((item) => item.nonApplicableActions?.includes('stitch1'))!;
    const logs = station.actions.filter((item) => !variant.nonApplicableActions?.includes(item.id)).map((item) => ({ actionId: item.id, status: 'done' as const }));
    expect(calculateOsceScore(station, variant, logs)).toBe(100);
  });

  it('requires appropriate recorded prerequisites for conditional clinical steps', () => {
    const logs = [
      { actionId: 'hands', status: 'done' as const },
      { actionId: 'explain', status: 'done' as const },
      { actionId: 'materials', status: 'done' as const },
      { actionId: 'position', status: 'done' as const },
    ];
    expect(canCompleteOsceAction('preventivo', 'speculum', logs)).toBe(true);
    expect(canCompleteOsceAction('preventivo', 'collect', logs)).toBe(false);
    expect(canCompleteOsceAction('preventivo', 'collect', [...logs, { actionId: 'speculum', status: 'done' as const }])).toBe(true);
    expect(canCompleteOsceAction('preventivo', 'remove_speculum', logs)).toBe(false);
    expect(canCompleteOsceAction('preventivo', 'remove_speculum', [...logs, { actionId: 'collect', status: 'done' as const }])).toBe(true);
    expect(canCompleteOsceAction('pressao', 'measure', [])).toBe(false);
    expect(canCompleteOsceAction('pressao', 'measure', ['identify', 'interference', 'position', 'cuff'].map((actionId) => ({ actionId, status: 'done' as const })))).toBe(true);
    expect(canCompleteOsceAction('sutura', 'stitch1', [])).toBe(false);
    expect(canCompleteOsceAction('imc', 'calculate', [{ actionId: 'weigh', status: 'done' }, { actionId: 'height', status: 'done' }])).toBe(true);
  });

  it('provides findings only through the corresponding clinical action', () => {
    const fallStation = osceStations.find((item) => item.id === 'queda')!;
    const fallVariant = fallStation.variants?.[0];
    const orthostatic = getClinicalResult(fallStation, fallVariant, 'orthostatic');
    expect(orthostatic?.content).toContain('tontura');
    expect(orthostatic?.source).toBe('medida simulada');

    const pressureStation = osceStations.find((item) => item.id === 'pressao')!;
    expect(getClinicalResult(pressureStation, pressureStation.variants?.[0], 'measure')?.content).toContain('124/78');
    expect(getClinicalResult(pressureStation, pressureStation.variants?.[0], 'reading')).toBeUndefined();
    expect(getClinicalResult(pressureStation, pressureStation.variants?.[4], 'measure')).toBeUndefined();
    const fallVitalsStation = osceStations.find((item) => item.id === 'queda')!;
    expect(getClinicalResult(fallVitalsStation, fallVitalsStation.variants?.[4], 'vitals')).toBeUndefined();

    const volvulus = osceStations.find((item) => item.id === 'volvo')!;
    const volvulusVariant = volvulus.variants?.[0];
    expect(getClinicalResult(volvulus, volvulusVariant, 'viewer')?.content).toContain('volvo de sigmoide');
    expect(getClinicalResult(volvulus, volvulusVariant, 'tests')).toBeUndefined();
    expect(getClinicalResult(volvulus, volvulusVariant, 'coffee')).toBeUndefined();
  });

  it('keeps anthropometric results tied to measurement actions', () => {
    const station = osceStations.find((item) => item.id === 'imc')!;
    const variant = station.variants?.[0];
    expect(getClinicalResult(station, variant, 'weigh')?.content).toContain('72,4 kg');
    expect(getClinicalResult(station, variant, 'height')?.content).toContain('1,74 m');
    expect(getClinicalResult(station, variant, 'calculate')).toBeUndefined();
  });

  it('keeps evaluator-only answer keys out of patient prompts', () => {
    const station = osceStations.find((item) => item.id === 'birads')!;
    const variant = station.variants?.[0];
    expect(buildPatientContext(station, variant)).not.toContain(variant?.expectedClassification);
    expect(buildEvaluatorContext(station, variant)).toContain(variant?.expectedClassification);
  });
});
