import { describe, expect, it } from 'vitest';
import { osceStations } from '@/lib/osce';

describe('OSCE stations', () => {
  it('provides the ten requested practical station areas', () => {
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
});
