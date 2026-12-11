import { describe, expect, it } from 'vitest';
import { environments, getEnvironment, patientReply } from '@/lib/simulation';
describe('Ambientes de atendimento',()=>{
 it('disponibiliza UBS, OSC e Emergência',()=>{expect(environments.map(environment=>environment.name)).toEqual(['UBS','OSC','Emergência']);});
 it('usa o caso do ambiente selecionado',()=>{expect(getEnvironment('emergencia').complaint).toBe('Dor no peito');expect(getEnvironment('osc').patient).toBe('José Santos');});
 it('responde a uma mensagem sem integração externa',()=>{expect(patientReply('Qual seu nome e idade?','ubs')).toBe('Meu nome é Ana Martins e tenho 42 anos.');});
});
