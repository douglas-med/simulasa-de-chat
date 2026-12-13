import { beforeEach, describe, expect, it, vi } from 'vitest';
import { stationById } from '@/lib/osce';
import { assessVolvoAttempt } from '@/lib/osce-volvo-assessment';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));

const station = stationById('volvo');
const variant = station.variants![0]!;

beforeEach(() => invoke.mockReset());

describe('correção da estação de volvo', () => {
  it('não preenche o diagnóstico sindrômico a partir de uma resposta etiológica', async () => {
    const result = await assessVolvoAttempt(station, variant, [], { etiologic_diagnosis: 'Torção do sigmoide' }, []);
    expect(result.logs.map(({ actionId, status }) => [actionId, status])).toEqual([['etiologic_diagnosis', 'done']]);
    expect(invoke).not.toHaveBeenCalled();
  });

  it('não confunde evidência da conduta com evidência de interpretação', async () => {
    invoke.mockResolvedValue({ data: { actions: [
      { id: 'coffee', status: 'done', evidence: 'Descompressão endoscópica urgente' },
      { id: 'specific_management', status: 'partial', evidence: 'Descompressão endoscópica urgente' },
      { id: 'hands', status: 'done', evidence: 'Descompressão endoscópica urgente' },
    ] } });
    const result = await assessVolvoAttempt(station, variant, [{ actionId: 'viewer', status: 'done' }], { coffee: 'Alça dilatada', specific_management: 'Descompressão endoscópica urgente' }, []);
    expect(result.logs).toContainEqual({ actionId: 'coffee', status: 'skipped', note: 'Alça dilatada' });
    expect(result.logs).toContainEqual({ actionId: 'specific_management', status: 'partial', note: 'Descompressão endoscópica urgente' });
    expect(result.logs.some(({ actionId }) => actionId === 'hands')).toBe(false);
  });

  it('exige acesso ao exame e preserva a resposta escrita se a correção ficar indisponível', async () => {
    invoke.mockRejectedValue(new Error('offline'));
    const result = await assessVolvoAttempt(station, variant, [], { coffee: 'Grão de café', stabilize: 'Jejum e hidratação' }, []);
    expect(result.logs).toEqual([{ actionId: 'stabilize', status: 'skipped', note: 'Jejum e hidratação' }]);
    expect(result.message).toContain('indisponível');
  });
});
