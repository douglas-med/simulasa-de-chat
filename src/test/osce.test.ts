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
});
