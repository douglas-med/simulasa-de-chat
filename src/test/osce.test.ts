import { describe, expect, it } from 'vitest';
import { getClinicalResult } from '@/lib/osce-clinical-results';
import { calculateOsceScore, canCompleteOsceAction, isOsceAnswerCorrect } from '@/lib/osce-attempt';
import { osceStations } from '@/lib/osce';
import { safeVolvoReply } from '@/lib/osce-volvo-dialogue';
import { volvoCriterion } from '@/lib/osce-volvo-checklist';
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

  it('distinguishes checked literature from local clinical validation for volvo', () => {
    for (const station of osceStations) {
      expect(station.variants?.every((variant) => variant.validation === (station.id === 'volvo' ? 'reference-checked' : 'provisional'))).toBe(true);
    }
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
    expect(getClinicalResult(volvulus, volvulusVariant, 'viewer')?.content).toContain('grão de café');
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

  it('exposes individual volvulus findings only after their respective examination actions', () => {
    const station = osceStations.find((item) => item.id === 'volvo')!;
    const variant = station.variants?.[0];
    expect(station.variants).toHaveLength(3);
    expect(variant?.age).toBe(78);
    expect(variant?.scenario).toContain('não foram informados');
    expect(getClinicalResult(station, variant, 'inspection')?.content).toContain('globoso e distendido');
    expect(getClinicalResult(station, variant, 'auscultation')?.content).toContain('aumentados');
    expect(getClinicalResult(station, variant, 'percussion')?.content).toContain('Hipertimpanismo');
    expect(getClinicalResult(station, variant, 'superficial_palpation')?.content).toContain('Dor');
    expect(getClinicalResult(station, variant, 'deep_palpation')?.content).toContain('sem sinais de peritonite');
    expect(getClinicalResult(station, variant, 'viewer')?.content).toContain('grão de café');
    expect(getClinicalResult(station, variant, 'tests')).toBeUndefined();
    expect(getClinicalResult(station, variant, 'coffee')).toBeUndefined();
    expect(canCompleteOsceAction('volvo', 'auscultation', [])).toBe(false);
    expect(canCompleteOsceAction('volvo', 'deep_palpation', [{ actionId: 'inspection', status: 'done' }, { actionId: 'auscultation', status: 'done' }, { actionId: 'percussion', status: 'done' }])).toBe(false);
    expect(canCompleteOsceAction('volvo', 'viewer', [])).toBe(false);
  });

  it('scores syndromic and etiologic diagnoses separately and accepts equivalent clinical phrasing', () => {
    expect(isOsceAnswerCorrect('volvo', 'syndromic_diagnosis', 'Obstrução intestinal', 'Abdome agudo obstrutivo')).toBe(true);
    expect(isOsceAnswerCorrect('volvo', 'syndromic_diagnosis', 'Volvo de sigmoide', 'Abdome agudo obstrutivo')).toBe(false);
    expect(isOsceAnswerCorrect('volvo', 'etiologic_diagnosis', 'Torção do sigmoide', 'Volvo de sigmoide')).toBe(true);
    expect(isOsceAnswerCorrect('volvo', 'etiologic_diagnosis', 'Abdome agudo obstrutivo', 'Volvo de sigmoide')).toBe(false);
    expect(isOsceAnswerCorrect('volvo', 'etiologic_diagnosis', 'Não é volvo de sigmoide', 'Volvo de sigmoide')).toBe(false);
    expect(isOsceAnswerCorrect('volvo', 'etiologic_diagnosis', 'Volvo de sigmoide sem sinais de peritonite', 'Volvo de sigmoide')).toBe(true);
  });

  it('keeps volvulus imaging descriptive and differentiates expected management by severity', () => {
    const station = osceStations.find((item) => item.id === 'volvo')!;
    const variants = station.variants!;
    const findings = variants.map((variant) => getClinicalResult(station, variant, 'viewer')?.content);
    expect(findings[0]).toContain('grão de café');
    expect(findings[1]).toContain('U invertido');
    expect(findings[2]).toContain('ar livre');
    expect(findings.every((finding) => !/volvo|sigmoide/i.test(finding ?? ''))).toBe(true);
    const management = station.actions.find((action) => action.id === 'specific_management')!;
    const definitive = station.actions.find((action) => action.id === 'definitive_management')!;
    expect(volvoCriterion(management, variants[0], 0).expected).toContain('endoscópica flexível urgente');
    expect(volvoCriterion(management, variants[1], 1).expected).toContain('Não tente descompressão');
    expect(volvoCriterion(definitive, variants[0], 0).expected).toContain('mesma internação');
    expect(volvoCriterion(definitive, variants[2], 2).expected).toContain('ressecção urgente');
  });

  it('gates each volvo exam step and preserves the dialogue without repeating a diagnosis', () => {
    const order = ['hands', 'inspection', 'auscultation', 'percussion', 'superficial_palpation', 'deep_palpation'];
    for (const [index, id] of order.entries()) {
      const complete = order.slice(0, index).map((actionId) => ({ actionId, status: 'done' as const }));
      expect(canCompleteOsceAction('volvo', id, complete)).toBe(true);
      if (index > 0) expect(canCompleteOsceAction('volvo', id, complete.slice(0, -1))).toBe(false);
    }
    expect(safeVolvoReply('Já teve episódio parecido? Usa remédio?', 0)).toContain('episódio parecido');
    expect(safeVolvoReply('Eliminou fezes ou gases?', 0)).toMatch(/evacuar.*gases/);
    expect(safeVolvoReply('Teve náuseas ou vômitos?', 0)).toContain('Não consigo dar detalhes');
    expect(safeVolvoReply('O que significa esse exame?', 0, 'Significa volvo de sigmoide.')).not.toContain('volvo');
    expect(safeVolvoReply('Está doendo?', 1)).toContain('ficando pior');
  });

  it('keeps evaluator-only answer keys out of patient prompts', () => {
    const station = osceStations.find((item) => item.id === 'birads')!;
    const variant = station.variants?.[0];
    expect(buildPatientContext(station, variant)).not.toContain(variant?.expectedClassification);
    expect(buildEvaluatorContext(station, variant)).toContain(variant?.expectedClassification);
  });
});
