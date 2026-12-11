import { describe, expect, it } from 'vitest';
import { getClinicalResult } from '@/lib/osce-clinical-results';
import { osceStations } from '@/lib/osce';
import { selectNextVariantIndex } from '@/lib/osce-variants';

describe('OSCE stations', () => {
  it('provides the ten currently registered station themes', () => {
    expect(osceStations.map((station) => station.id)).toEqual([
      'preventivo', 'vaginose', 'birads', 'sutura', 'volvo', 'hernia', 'queda', 'psoriase', 'pressao', 'imc',
    ]);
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

  it('provides stable result records for actions that disclose clinical findings', () => {
    const station = osceStations.find((item) => item.id === 'queda')!;
    const result = getClinicalResult(station, station.variants?.[0], 'orthostatic');
    expect(result?.content).toContain('tontura');
    expect(result?.source).toBe('descrição textual educacional');
  });
});
