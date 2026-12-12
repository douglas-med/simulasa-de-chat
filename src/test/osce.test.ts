import { describe, expect, it } from 'vitest';
import { getClinicalResult } from '@/lib/osce-clinical-results';
import { calculateOsceScore } from '@/lib/osce-attempt';
import { osceStations } from '@/lib/osce';
import { selectNextVariantIndex } from '@/lib/osce-variants';

describe('OSCE stations', () => {
  it('provides the ten currently registered station themes', () => {
    expect(osceStations.map((station) => station.id)).toEqual([
      'preventivo', 'vaginose', 'birads', 'sutura', 'volvo', 'hernia', 'queda', 'psoriase', 'pressao', 'imc',
    ]);
  });

  it('contains 48 uniquely identified variants with unique action IDs per station', () => {
    const variants = osceStations.flatMap((station) => station.variants ?? []);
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

  it('declares only valid action IDs as non-applicable', () => {
    for (const station of osceStations) {
      const actionIds = new Set(station.actions.map((item) => item.id));
      for (const variant of station.variants ?? []) {
        expect((variant.nonApplicableActions ?? []).every((id) => actionIds.has(id)), `${station.id}/${variant.label}`).toBe(true);
      }
    }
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

  it('provides findings only through the corresponding clinical action', () => {
    const fallStation = osceStations.find((item) => item.id === 'queda')!;
    const fallVariant = fallStation.variants?.[0];
    const orthostatic = getClinicalResult(fallStation, fallVariant, 'orthostatic');
    expect(orthostatic?.content).toContain('tontura');
    expect(orthostatic?.source).toBe('descrição textual educacional');

    const pressureStation = osceStations.find((item) => item.id === 'pressao')!;
    expect(getClinicalResult(pressureStation, pressureStation.variants?.[0], 'measure')?.content).toContain('124/78');
    expect(getClinicalResult(pressureStation, pressureStation.variants?.[0], 'reading')).toBeUndefined();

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
});
