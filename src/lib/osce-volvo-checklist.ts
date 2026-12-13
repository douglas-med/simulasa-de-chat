import type { OsceAction, OsceVariant } from './osce';

export const volvoWrittenActions = new Set(['coffee', 'stabilize', 'specific_management', 'definitive_management', 'consult']);
export const volvoDialogueActions = new Set(['presentation', 'explain_exam', 'history', 'communication']);

export const volvoReferences = [
  { label: 'Tian et al. WSES consensus guidelines on sigmoid volvulus management (2023), recomendações 1–6', url: 'https://doi.org/10.1186/s13017-023-00502-x' },
  { label: 'Ferguson. Clinical Methods, capítulo 93: exame do abdome', url: 'https://www.ncbi.nlm.nih.gov/books/NBK420/' },
  { label: 'Chen e Kapadia. Large Bowel Obstruction: Etiologies, Diagnosis, and Management', url: 'https://doi.org/10.1055/s-0043-1777452' },
];

const reasons: Record<string, string> = {
  presentation: 'Confirmar a identidade reduz erros e estabelece uma relação de confiança.',
  hands: 'A higiene antes do contato reduz a transmissão de microrganismos.',
  explain_exam: 'A pessoa precisa entender o exame e poder concordar, recusar ou pedir uma pausa.',
  history: 'A parada de fezes e gases orienta a investigação de obstrução; vômitos significativos influenciam o suporte inicial.',
  stability: 'Instabilidade exige reanimação e avaliação cirúrgica imediatas, em paralelo.',
  complications: 'Isquemia, perfuração e peritonite mudam a intervenção e sua urgência. Ausência de peritonite não exclui isquemia.',
  inspection: 'Permite caracterizar a distensão e não omitir a região de possíveis hérnias inguinais.',
  auscultation: 'Auscultar antes da percussão e palpação segue a sequência clínica tradicional. O achado isolado não fecha o diagnóstico.',
  percussion: 'O predomínio de timpanismo ajuda a reconhecer a presença de gás nas alças distendidas.',
  superficial_palpation: 'Localiza a sensibilidade e a defesa antes de considerar pressão mais profunda.',
  deep_palpation: 'Defesa involuntária e rigidez sugerem irritação peritoneal; não é necessário forçar uma manobra dolorosa.',
  tests: 'A radiografia simples pode identificar um padrão característico ou ar livre. Não deve atrasar cirurgia em uma emergência evidente.',
  viewer: 'Solicitar um exame não demonstra que seus achados foram consultados.',
  coffee: 'Interpretar a morfologia da alça e possíveis sinais de complicação orienta a decisão; a radiografia não atesta viabilidade intestinal.',
  syndromic_diagnosis: 'Reconhecer a síndrome orienta o suporte inicial, mesmo antes de definir a causa.',
  etiologic_diagnosis: 'Identificar a causa e o segmento envolvido orienta a estratégia de descompressão ou ressecção.',
  stabilize: 'Suporte inicial reduz as consequências de hipovolemia, dor e distúrbios hidroeletrolíticos enquanto se organiza o tratamento.',
  specific_management: 'Endoscopia é a primeira linha apenas no quadro não complicado; tentar descompressão diante de suspeita de complicação pode atrasar cirurgia.',
  definitive_management: 'A descompressão isolada não previne recorrência e não trata intestino inviável ou perfurado.',
  consult: 'A equipe cirúrgica avalia viabilidade, urgência e risco operatório. A avaliação não deve esperar o desfecho de uma colonoscopia.',
  communication: 'Uma explicação clara ajuda o paciente a entender o motivo da internação e a participar das decisões.',
};

export function volvoCriterion(action: OsceAction, variant: OsceVariant | undefined, variantIndex: number) {
  let expected = variant?.expectedAnswers?.[action.id] ?? action.tip;
  if (action.id === 'coffee') expected = variant?.expectedInterpretation ?? expected;
  if (action.id === 'stabilize' && variantIndex > 0) expected = 'Inicie reanimação com acesso IV, fluidos e monitorização; mantenha jejum, ofereça analgesia conforme avaliação e inicie antibiótico de amplo espectro pela suspeita de complicação. Sonda nasogástrica não é automática nem deve atrasar a intervenção.';
  if (action.id === 'specific_management') expected = variantIndex === 0
    ? 'Indique descompressão endoscópica flexível urgente somente se não houver suspeita de isquemia, perfuração ou peritonite, com avaliação da viabilidade da mucosa. Se houver falha ou intestino inviável/perfurado, indique cirurgia urgente.'
    : 'Não tente descompressão endoscópica diante da suspeita de complicação. Priorize avaliação e abordagem cirúrgica emergenciais em paralelo à reanimação.';
  if (action.id === 'definitive_management') expected = variantIndex === 0
    ? 'Após descompressão bem-sucedida, planeje sigmoidectomia precoce, preferencialmente na mesma internação, conforme risco operatório. Não deixe o tratamento para um retorno indefinido.'
    : 'Planeje ressecção urgente do segmento comprometido com a equipe cirúrgica; não adie para uma internação eletiva nem espere tentativa endoscópica.';
  if (action.id === 'deep_palpation' && variantIndex === 2) expected = 'Reconheça a defesa e a rigidez já presentes e interrompa a progressão da palpação. Não force pressão profunda quando o peritonismo já é evidente.';
  return { expected, reason: reasons[action.id] ?? action.tip };
}
