import { osceStations } from '@/lib/osce';

export const facultyOsceTiming = {
  readingSeconds: 60,
  executionSeconds: 300,
  feedbackSeconds: 60,
} as const;

export const tenthPeriodAreas = [
  { name: 'Cirurgia', stationIds: ['sutura', 'hernia'] },
  { name: 'Ginecologia', stationIds: ['preventivo', 'birads'] },
  { name: 'MFC / APS', stationIds: ['pressao', 'queda'] },
] as const;

export const tenthPeriodStations = tenthPeriodAreas.flatMap((area) =>
  area.stationIds.map((id) => ({ area: area.name, station: osceStations.find((station) => station.id === id)! })),
);

export const publicStationTasks: Record<string, string[]> = {
  preventivo: [
    'Realize as perguntas pertinentes antes do procedimento.',
    'Execute a coleta do exame preventivo.',
    'Finalize o procedimento e oriente a paciente.',
  ],
  birads: [
    'Posicione o exame no visualizador disponível.',
    'Analise o exame e informe sua classificação.',
    'Explique o resultado e oriente a investigação necessária.',
  ],
  sutura: [
    'Realize dois pontos simples no ferimento apresentado.',
    'Finalize o procedimento e descarte os materiais utilizados.',
    'Oriente os cuidados domiciliares e realize a prescrição solicitada.',
  ],
  hernia: [
    'Realize o exame físico direcionado à região inguinal.',
    'Identifique a condição clínica apresentada.',
    'Informe a conduta adequada.',
  ],
  pressao: ['Realize a aferição da pressão arterial.', 'Registre o valor obtido.'],
  queda: [
    'Investigue os fatores associados à queda.',
    'Avalie a pressão arterial e os medicamentos em uso.',
    'Defina a conduta e oriente a prevenção de novas quedas.',
  ],
};

export type FacultyOscePhase = 'reading' | 'execution' | 'feedback';

export function phaseDuration(phase: FacultyOscePhase) {
  return phase === 'reading'
    ? facultyOsceTiming.readingSeconds
    : phase === 'execution'
      ? facultyOsceTiming.executionSeconds
      : facultyOsceTiming.feedbackSeconds;
}
