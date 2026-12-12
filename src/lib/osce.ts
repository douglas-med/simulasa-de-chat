import { stationVariants } from './osce-case-data';

export type OsceMode = 'training' | 'exam';
export type OsceCategory = 'Ginecologia' | 'Cirurgia' | 'Atenção Primária' | 'Habilidades clínicas';
export type OsceAction = {
  id: string;
  label: string;
  category: string;
  weight: number;
  critical?: boolean | undefined;
  tip: string;
  options?: string[] | undefined;
  expected?: string | undefined;
};
export type OsceVariant = {
  label: string;
  scenario: string;
  patient?: string;
  age?: number;
  finding?: string;
  examDate?: string;
  comparison?: string;
  limitation?: string;
  expectedClassification?: string;
  management?: string;
  patientReply?: string;
  patientContext?: string;
  physicalFindings?: Record<string, string>;
  examResult?: string;
  expectedInterpretation?: string;
  resolution?: string;
  expectedAnswers?: Record<string, string>;
  validation?: 'provisional' | 'reference-checked' | 'clinically-reviewed';
  nonApplicableActions?: string[];
};
export type OsceStation = {
  id: string;
  title: string;
  category: OsceCategory;
  patient: string;
  age: number;
  door: string;
  scenario: string;
  variants?: OsceVariant[];
  actions: OsceAction[];
  patientReplies: { match: RegExp; reply: string }[];
};

const action = (id: string, label: string, category: string, tip: string, weight = 1, critical = false, options?: string[], expected?: string): OsceAction => ({ id, label, category, tip, weight, critical, options, expected });

export const osceStations: OsceStation[] = [
  {
    id: 'preventivo', title: 'Exame preventivo ginecológico', category: 'Ginecologia', patient: 'Mariana Costa', age: 34,
    door: 'Realize o atendimento e a coleta do exame preventivo. Explique o que está fazendo e encerre o procedimento com segurança.',
    scenario: 'Paciente comparece para rastreamento do câncer do colo do útero. Verifique se a coleta deve ocorrer hoje e conduza a consulta com privacidade e consentimento.',
    actions: [
      action('introduce', 'Apresentar-se e confirmar identificação', 'Comunicação', 'Apresente-se e confirme dois identificadores antes de iniciar.'),
      action('explain', 'Explicar procedimento e obter consentimento', 'Comunicação', 'Explique etapas e desconfortos possíveis, permitindo recusa ou pausa.'),
      action('privacy', 'Garantir privacidade e oferecer acompanhante', 'Comunicação', 'Proteja a privacidade e explique a possibilidade de acompanhante.'),
      action('sex', 'Perguntar sobre relação sexual recente', 'Anamnese', 'A dica dos professores inclui relação nos últimos três dias; confirme a recomendação local atual.'),
      action('vaginal_meds', 'Perguntar sobre cremes ou medicamentos vaginais', 'Anamnese', 'Investigue uso recente de produtos intravaginais.'),
      action('bleeding', 'Investigar sangramento vaginal e sintomas', 'Anamnese', 'Sangramento pode exigir investigação diagnóstica, não apenas rastreamento.'),
      action('hands', 'Higienizar as mãos e usar EPI', 'Biossegurança', 'Higienize as mãos e use EPI conforme risco e protocolo do serviço.'),
      action('materials', 'Separar espéculo e materiais de coleta', 'Preparação', 'Prepare espéculo apropriado, espátula/escova e lâmina ou frasco conforme método.'),
      action('position', 'Orientar e posicionar a paciente', 'Execução técnica', 'Garanta conforto, explicação e posicionamento adequado.'),
      action('speculum', 'Introduzir espéculo e visualizar o colo', 'Execução técnica', 'Lubrificação e técnica devem seguir protocolo do método e serviço.'),
      action('collect', 'Realizar coleta conforme método do cenário', 'Execução técnica', 'A coleta deve seguir o método validado adotado pelo serviço.'),
      action('sample', 'Acondicionar e identificar a amostra', 'Execução técnica', 'Identifique a amostra junto à paciente e encaminhe conforme fluxo local.'),
      action('remove_speculum', 'Retirar o espéculo após a coleta, se realizada', 'Finalização', 'Após concluir a coleta indicada, retire o espéculo com visualização e cuidado. Se a coleta for adiada, registre a justificativa e não execute uma etapa incompatível.', 3, true),
      action('comfort', 'Verificar conforto e orientar acompanhamento', 'Orientações', 'Oriente como e quando acessar o resultado e o seguimento conforme protocolo vigente.'),
    ],
    patientReplies: [
      { match: /rela|sexo/, reply: 'Tive relação há dois dias.' },
      { match: /creme|medic|vagin/, reply: 'Usei um creme vaginal há quatro dias.' },
      { match: /sangra|sangramento/, reply: 'Não estou sangrando agora e não tive sangramento fora do período menstrual.' },
      { match: /ident|nome|idade/, reply: 'Sou Mariana Costa, tenho 34 anos.' },
    ],
  },
  {
    id: 'vaginose', title: 'Preventivo e corrimento vaginal', category: 'Ginecologia', patient: 'Luiza Almeida', age: 29,
    door: 'Atenda a paciente com queixa ginecológica. Investigue os sintomas, faça exame dirigido e proponha avaliação e manejo.',
    scenario: 'Corrimento vaginal com odor. O rastreamento do colo, se devido, não substitui a investigação diagnóstica da queixa atual.',
    actions: [
      action('history', 'Investigar corrimento, odor, duração e sintomas', 'Anamnese', 'Caracterize início, aspecto, odor, prurido, dor, disúria e febre.'),
      action('sexual', 'Investigar história sexual e risco de IST com respeito', 'Anamnese', 'Pergunte de modo acolhedor e confidencial, sem pressupostos.'),
      action('pregnancy', 'Verificar possibilidade de gestação e antecedentes', 'Anamnese', 'Considere gestação, recorrência, tratamentos prévios e alergias.'),
      action('exam', 'Explicar e realizar exame ginecológico consentido', 'Exame físico', 'Inspecione e examine conforme sintomas e consentimento.'),
      action('tests', 'Selecionar testes pertinentes ao diagnóstico diferencial', 'Raciocínio clínico', 'Considere microscopia, pH e testes disponíveis; exclua causas alternativas.'),
      action('diagnosis', 'Registrar hipótese diagnóstica', 'Diagnóstico', 'Vaginose bacteriana é hipótese compatível; use critérios diagnósticos apropriados.'),
      action('treatment', 'Definir tratamento individualizado', 'Conduta', 'Escolha esquema conforme diretriz atual, alergias e contexto; registre a prescrição.'),
      action('counsel', 'Orientar uso, retorno e sinais de alerta', 'Orientações', 'Explique tratamento, recorrência e quando retornar.'),
      action('screening', 'Avaliar se rastreamento preventivo está indicado', 'Prevenção', 'Não use o preventivo para diagnosticar a causa do corrimento.'),
    ],
    patientReplies: [
      { match: /corrimento|secreção/, reply: 'É um corrimento fino, meio acinzentado, há cerca de uma semana.' },
      { match: /odor|cheiro/, reply: 'Notei um cheiro forte, principalmente depois da relação.' },
      { match: /coça|prurido|dor|febre/, reply: 'Não tenho febre nem dor pélvica. A coceira é pouca.' },
      { match: /alerg|medic|tratamento/, reply: 'Não conheço alergias. Não usei remédios para isso.' },
    ],
  },
  {
    id: 'birads', title: 'Mamografia e comunicação de resultado', category: 'Ginecologia', patient: 'Helena Rocha', age: 56,
    door: 'Avalie o exame apresentado, explique seu significado à paciente e proponha os próximos passos com empatia.',
    scenario: 'Paciente retorna para discutir resultado de exame mamário. Consulte o laudo textual educacional apresentado na estação; não há imagem diagnóstica real anexada.',
    variants: [
      { label: 'Rastreamento sem achados suspeitos · BI-RADS 1', patient: 'Lúcia Martins', age: 52, scenario: 'Paciente tranquila, assintomática, em rastreamento, sem história familiar relevante e sem exames anteriores disponíveis para comparação.', finding: 'Mamografia bilateral de rastreamento. Parênquima com densidades fibroglandulares esparsas. Não foram identificadas massas, distorções arquiteturais ou calcificações suspeitas.', examDate: '12/03/2025', comparison: 'Sem exame anterior disponível para comparação.', limitation: 'Representação textual educacional; não substitui imagem nem laudo radiológico real.', expectedClassification: 'BI-RADS 1', management: 'Rastreamento de rotina conforme idade, risco individual e diretriz local vigente.', patientReply: 'Fico aliviada. Então não preciso fazer mais nada agora?' },
      { label: 'Achado benigno · BI-RADS 2', patient: 'Marta Oliveira', age: 61, scenario: 'Paciente assintomática, com ansiedade moderada por histórico familiar de câncer de mama em tia após os 70 anos. Exame anterior disponível.', finding: 'Mamografia bilateral. Calcificações vasculares bilaterais de morfologia tipicamente benigna, sem massa ou distorção suspeita.', examDate: '18/02/2025', comparison: 'Sem mudança significativa em relação ao exame de 2023.', limitation: 'Representação textual educacional; não substitui imagem nem laudo radiológico real.', expectedClassification: 'BI-RADS 2', management: 'Rastreamento de rotina; individualizar intervalo conforme risco e protocolo vigente.', patientReply: 'Essas calcificações podem virar câncer? Preciso repetir logo?' },
      { label: 'Provavelmente benigno · BI-RADS 3', patient: 'Ana Beatriz Souza', age: 46, scenario: 'Paciente preocupada por nódulo palpável móvel, investigado clinicamente. Sem diagnóstico prévio de câncer de mama.', finding: 'Nódulo oval, circunscrito, não calcificado, sem distorção arquitetural, com aspecto provavelmente benigno no exame diagnóstico textual do caso.', examDate: '04/04/2025', comparison: 'Achado não demonstrado no exame de 2022.', limitation: 'Representação textual educacional; decisão de acompanhamento requer laudo e avaliação radiológica reais.', expectedClassification: 'BI-RADS 3', management: 'Acompanhamento por imagem em intervalo curto conforme recomendação radiológica e protocolo vigente; reavaliar sintomas e risco.', patientReply: 'Se parece benigno, por que preciso voltar para repetir o exame?' },
      { label: 'Achado suspeito · BI-RADS 4', patient: 'Carolina Mendes', age: 58, scenario: 'Paciente com nódulo palpável recente, apreensiva e com dificuldade em compreender termos médicos. Sem biópsia prévia.', finding: 'Massa irregular, de margens indistintas, associada a distorção arquitetural. Achado suspeito no exame diagnóstico textual do caso.', examDate: '22/01/2025', comparison: 'Alteração não identificada na mamografia de 2023.', limitation: 'Representação textual educacional; não fornece imagem nem substitui avaliação radiológica.', expectedClassification: 'BI-RADS 4', management: 'Indicar investigação diagnóstica com amostragem tecidual e encaminhamento apropriado, explicando que suspeita não confirma câncer.', patientReply: 'A palavra suspeito quer dizer que eu já tenho câncer? Vou precisar operar?' },
      { label: 'Altamente suspeito · BI-RADS 5', patient: 'Helena Rocha', age: 56, scenario: 'Paciente com nódulo palpável e ansiedade importante. O laudo textual apresenta achado altamente suspeito, ainda sem confirmação histopatológica.', finding: 'Massa irregular de alta densidade, margens espiculadas e distorção arquitetural associada. Achado altamente suspeito no exame diagnóstico textual do caso.', examDate: '10/02/2025', comparison: 'Novo achado em comparação com exame de 2022.', limitation: 'Representação textual educacional; a classificação não confirma malignidade sem diagnóstico tecidual.', expectedClassification: 'BI-RADS 5', management: 'Organizar investigação tecidual e avaliação especializada com prioridade apropriada, sem afirmar confirmação de câncer antes do diagnóstico histopatológico.', patientReply: 'No laudo diz que encontraram algo muito suspeito. Isso quer dizer que eu tenho câncer?' },
      { label: 'Exame inconclusivo · BI-RADS 0', patient: 'Rosa Fernandes', age: 50, scenario: 'Paciente assintomática, em rastreamento inicial, preocupada porque recebeu um resultado que não compreendeu.', finding: 'Estudo de rastreamento com assimetria focal que não pode ser caracterizada adequadamente nas incidências disponíveis.', examDate: '08/05/2025', comparison: 'Exames anteriores não foram disponibilizados ao serviço.', limitation: 'O resultado indica necessidade de complementação; não permite caracterizar definitivamente o achado nesta etapa.', expectedClassification: 'BI-RADS 0', management: 'Solicitar avaliação adicional por imagem e/ou comparação com exames prévios antes de conclusão; não comunicar como diagnóstico de câncer.', patientReply: 'O exame ficou incompleto? Isso significa que encontraram alguma coisa grave?' },
      { label: 'Malignidade já confirmada · BI-RADS 6', patient: 'Patrícia Alves', age: 64, scenario: 'Paciente em seguimento especializado após biópsia prévia com malignidade confirmada; o exame é realizado para planejamento e acompanhamento da doença conhecida.', finding: 'Massa irregular com distorção arquitetural no local previamente biopsiado; há confirmação histopatológica de malignidade registrada no contexto clínico.', examDate: '27/03/2025', comparison: 'Lesão corresponde ao local da biópsia diagnóstica de fevereiro de 2025.', limitation: 'Representação textual educacional. BI-RADS 6 pressupõe malignidade previamente comprovada por biópsia.', expectedClassification: 'BI-RADS 6', management: 'Manter cuidado coordenado com equipe especializada e utilizar o exame conforme objetivo clínico e plano terapêutico individual.', patientReply: 'Esse exame quer dizer que o câncer piorou ou é só uma etapa do meu acompanhamento?' },
    ],
    actions: [
      action('identity', 'Apresentar-se, confirmar identidade e acolher', 'Comunicação', 'Confirme identidade e pergunte o que a paciente já entendeu.'),
      action('viewer', 'Abrir e consultar o laudo mamográfico', 'Interpretação', 'Acesse o laudo textual disponível e identifique os achados, a data, a comparação e as limitações. Abrir o exame não equivale a interpretá-lo.'),
      action('history', 'Investigar sintomas e antecedentes mamários', 'Anamnese', 'Pergunte sobre nódulo, sintomas, antecedentes e exames anteriores.'),
      action('classify', 'Registrar classificação radiológica', 'Interpretação', 'Interprete os achados apresentados e selecione uma classificação. A classificação registrada é comparada à variante atual.' , 2, false, ['BI-RADS 0', 'BI-RADS 1', 'BI-RADS 2', 'BI-RADS 3', 'BI-RADS 4', 'BI-RADS 5', 'BI-RADS 6'], 'BI-RADS 5'),
      action('explain', 'Explicar resultado sem exceder o que os achados permitem afirmar', 'Comunicação', 'Use linguagem simples, esclareça limites da classificação e não equipare suspeita à confirmação histológica.' , 3, true),
      action('next', 'Planejar investigação, encaminhamento ou rastreamento conforme o caso', 'Conduta', 'A conduta depende da classificação e do contexto da variante; não generalize uma conduta de alta suspeição.'),
      action('empathy', 'Verificar dúvidas, oferecer apoio e combinar seguimento', 'Comunicação', 'Acolha a reação, responda às dúvidas com informação proporcional ao resultado e confirme compreensão.'),
    ],
    patientReplies: [
      { match: /resultado|exame|mamografia/, reply: 'Queria entender melhor o resultado. O que ele significa para mim?' },
      { match: /medo|preocup|ansiosa/, reply: 'Estou preocupada e gostaria de saber quais são os próximos passos.' },
    ],
  },
  {
    id: 'sutura', title: 'Sutura simples interrompida', category: 'Cirurgia', patient: 'Rafael Mendes', age: 27,
    door: 'Avalie o ferimento, realize dois pontos simples interrompidos se apropriado e finalize o atendimento.',
    scenario: 'Laceração linear superficial em membro, sem sangramento ativo ou lesão profunda aparente. Confirme características antes de decidir pelo fechamento.',
    actions: [
      action('history', 'Investigar mecanismo, horário, alergias e vacinação antitetânica', 'Anamnese', 'Verifique contaminação, tempo, comorbidades, alergias e situação vacinal.'),
      action('wound', 'Examinar ferida e avaliar estruturas profundas', 'Exame físico', 'Avalie localização, extensão, perfusão, sensibilidade, função e contaminação.'),
      action('indication', 'Decidir se fechamento primário é apropriado', 'Raciocínio clínico', 'Considere contaminação, tecidos, tempo e risco; nem toda ferida deve ser fechada.'),
      action('consent', 'Explicar procedimento, obter consentimento e preparar campo', 'Preparação', 'Explique riscos e obtenha consentimento.'),
      action('clean', 'Irrigar, limpar e anestesiar quando indicado', 'Preparação', 'Irrigue e explore conforme necessidade; antissepsia e anestesia segundo protocolo.'),
      action('tools', 'Selecionar fio e manipular instrumentos', 'Execução técnica', 'Escolha material adequado à localização; prática digital não avalia destreza manual real.'),
      action('stitch1', 'Executar primeiro ponto simples se indicado', 'Execução técnica', 'Execute somente após avaliar e decidir que fechamento primário é apropriado; a variante pode exigir outra abordagem.'),
      action('stitch2', 'Executar segundo ponto simples se indicado', 'Execução técnica', 'O segundo ponto só é aplicável quando fechamento primário foi indicado. A quantidade não substitui avaliação presencial.'),
      action('dressing', 'Reavaliar aproximação e realizar curativo se indicado', 'Finalização', 'Confira perfusão, aproximação e hemostasia; faça curativo conforme necessário.'),
      action('sharps', 'Descartar agulha no recipiente de perfurocortantes', 'Biossegurança', 'Descarte imediatamente sem reencapar; recipiente apropriado para perfurocortantes.', 3, true),
      action('prescription', 'Registrar prescrição e cuidados domiciliares', 'Prescrição', 'Antibiótico não é obrigatório para toda sutura; individualize indicação.'),
      action('warning', 'Orientar sinais de infecção, retorno e retirada dos pontos', 'Orientações', 'Oriente higiene, sinais de alerta e prazo de retorno conforme localização.'),
    ],
    patientReplies: [
      { match: /alerg/, reply: 'Não tenho alergias conhecidas.' },
      { match: /tétano|vacina/, reply: 'Não lembro quando tomei a última vacina contra tétano.' },
      { match: /como|aconteceu|mecanismo|quando/, reply: 'Cortei o antebraço numa chapa limpa há cerca de duas horas.' },
    ],
  },
  {
    id: 'volvo', title: 'Dor e distensão abdominal', category: 'Cirurgia', patient: 'Antônio Lima', age: 71,
    door: 'Avalie o paciente com distensão abdominal, formule hipóteses e defina as medidas iniciais e a necessidade de avaliação especializada.',
    scenario: 'Dor progressiva, distensão e parada de eliminação de fezes e gases. Avalie estabilidade e sinais de complicação antes de definir conduta.',
    variants: [
      { label: 'Sem sinais de complicação', scenario: 'Paciente estável, sem peritonismo; imagem compatível com volvo de sigmoide sem sinais descritos de isquemia ou perfuração.' },
      { label: 'Suspeita de isquemia', scenario: 'Dor intensa contínua, taquicardia e sinais laboratoriais/radiológicos que levantam suspeita de isquemia.' },
      { label: 'Perfuração / peritonite', scenario: 'Instabilidade, defesa involuntária e ar livre: suspeita de perfuração e peritonite.' },
    ],
    actions: [
      action('history', 'Investigar dor, distensão, evacuação e vômitos', 'Anamnese', 'Caracterize dor e distensão; pergunte sobre fezes, gases, náuseas e vômitos.'),
      action('risk', 'Investigar antecedentes e fatores predisponentes', 'Anamnese', 'Investigue episódios prévios, constipação, comorbidades e cirurgias.'),
      action('vitals', 'Avaliar sinais vitais e estabilidade hemodinâmica', 'Exame físico', 'Procure choque, desidratação e instabilidade.'),
      action('exam', 'Realizar exame abdominal e pesquisar peritonismo', 'Exame físico', 'Avalie distensão, ruídos, dor, defesa e sinais de irritação peritoneal.'),
      action('tests', 'Solicitar exames laboratoriais e imagem pertinentes', 'Exames', 'Investigue complicações e solicite imagem apropriada conforme estabilidade.'),
      action('viewer', 'Acessar o resultado da imagem', 'Exames', 'Consulte o resultado textual disponível para esta variante; acessar o exame não equivale a interpretá-lo.'),
      action('coffee', 'Interpretar imagem e reconhecer achado característico', 'Interpretação', 'Sinal do grão de café pode apoiar diagnóstico, mas não substitui avaliação completa.'),
      action('diagnosis', 'Formular hipótese de volvo de sigmoide', 'Diagnóstico', 'Integre quadro clínico e imagem.'),
      action('stabilize', 'Iniciar medidas de estabilização e suporte', 'Conduta', 'Acesso, jejum, reposição e monitorização conforme situação clínica e protocolo.'),
      action('complications', 'Diferenciar quadro sem complicação de isquemia/perfuração', 'Raciocínio clínico', 'A presença de peritonite, isquemia ou instabilidade altera a urgência e a estratégia.' , 3, true),
      action('consult', 'Solicitar avaliação cirúrgica especializada', 'Conduta', 'Acione equipe especializada prontamente; a conduta depende de complicações.'),
    ],
    patientReplies: [
      { match: /dor|abdomen|barriga/, reply: 'A barriga está inchada e dói cada vez mais desde ontem.' },
      { match: /fezes|gases|evacua/, reply: 'Não evacuo e não elimino gases desde ontem.' },
      { match: /vomit|náusea|enjoo/, reply: 'Estou enjoado e vomitei duas vezes.' },
    ],
  },
  {
    id: 'hernia', title: 'Aumento de volume inguinal', category: 'Cirurgia', patient: 'Paulo Nunes', age: 63,
    door: 'Avalie aumento de volume inguinal, procure sinais de complicação e defina a conduta mais segura.',
    scenario: 'Paciente com dor e abaulamento inguinal. Determine redutibilidade e sinais de obstrução ou estrangulamento sem manobras inseguras.',
    variants: [
      { label: 'Redutível', scenario: 'Abaulamento redutível, desconforto leve, sem sinais sistêmicos ou obstrução.' },
      { label: 'Encarcerada', scenario: 'Abaulamento irredutível, sem sinais claros de isquemia, requer avaliação urgente.' },
      { label: 'Estrangulada', scenario: 'Dor intensa contínua, pele hiperemiada, febre e sinais de obstrução: suspeita de estrangulamento.' },
    ],
    actions: [
      action('history', 'Investigar início, dor, evolução e relação com esforço', 'Anamnese', 'Caracterize abaulamento, dor, evolução e fatores desencadeantes.'),
      action('obstruction', 'Investigar vômitos, distensão e parada de fezes/gases', 'Anamnese', 'Investigue sintomas de obstrução intestinal.'),
      action('exam', 'Examinar região inguinal com consentimento', 'Exame físico', 'Examine ambos os lados, em pé e deitado, respeitando privacidade.'),
      action('redutibility', 'Avaliar redutibilidade somente se seguro', 'Exame físico', 'Não force redução; diante de suspeita de estrangulamento, evite manobra e acione cirurgia.'),
      action('classify', 'Classificar gravidade e sinais de estrangulamento', 'Raciocínio clínico', 'Dor contínua, sinais sistêmicos ou sofrimento local são sinais de alarme.', 3, true, ['Redutível, sem complicação', 'Encarcerada, sem sinais de estrangulamento', 'Suspeita de estrangulamento'], 'Suspeita de estrangulamento'),
      action('plan', 'Definir conduta e urgência apropriadas', 'Conduta', 'Estrangulamento suspeito é urgência cirúrgica; não atrase avaliação tentando redução.' , 3, true),
      action('counsel', 'Explicar plano e sinais de alarme', 'Comunicação', 'Explique a urgência e combine seguimento seguro.'),
    ],
    patientReplies: [
      { match: /dor|abaul|caroço|volume/, reply: 'Tenho um caroço na virilha que dói bastante desde hoje cedo.' },
      { match: /fezes|gases|vomit|náuse/, reply: 'Estou enjoado e ainda não consegui eliminar gases hoje.' },
      { match: /esforço|levantar|peso/, reply: 'Percebo mais quando levanto peso, mas desta vez não melhorou deitado.' },
    ],
  },
  {
    id: 'queda', title: 'Queda e hipotensão em pessoa idosa', category: 'Atenção Primária', patient: 'Dona Celeste', age: 78,
    door: 'Avalie a queda, investigue fatores contribuintes e planeje medidas de segurança e acompanhamento.',
    scenario: 'Queda recente, pressão baixa e uso de hidroclorotiazida. No caso construído, a revisão da prescrição é necessária; não generalize suspensão para outros pacientes.',
    actions: [
      action('fall', 'Investigar circunstâncias, síncope e lesões da queda', 'Anamnese', 'Esclareça mecanismo, pródromos, perda de consciência e trauma.'),
      action('history', 'Investigar quedas anteriores, comorbidades e função', 'Anamnese', 'Pergunte sobre recorrência, mobilidade e atividades funcionais.'),
      action('medications', 'Revisar medicamentos e identificar hidroclorotiazida', 'Anamnese', 'Reconcilie medicamentos, doses e horários, inclusive diurético.'),
      action('vitals', 'Aferir sinais vitais e pressão arterial', 'Habilidades clínicas', 'Meça com técnica adequada e avalie estabilidade.'),
      action('orthostatic', 'Avaliar hipotensão ortostática se apropriado', 'Habilidades clínicas', 'Considere medidas ortostáticas com segurança e sintomas.'),
      action('hydration', 'Avaliar hidratação e fatores contribuintes', 'Exame físico', 'Avalie volume, ingestão e causas reversíveis.'),
      action('review', 'Revisar prescrição considerando hipotensão do caso', 'Conduta', 'Neste cenário, discutir suspensão da hidroclorotiazida é esperado; decisões reais dependem de avaliação clínica.', 3, true),
      action('home', 'Orientar segurança domiciliar e prevenção de quedas', 'Orientações', 'Iluminação, retirar obstáculos, calçado adequado e apoio quando necessário.'),
      action('followup', 'Planejar acompanhamento e monitorar pressão', 'Conduta', 'Combine reavaliação de PA, função e revisão medicamentosa.'),
    ],
    patientReplies: [
      { match: /queda|aconteceu|tontura/, reply: 'Levantei da cama, fiquei tonta e caí. Não desmaiei, mas bati o braço.' },
      { match: /remédio|medica|hidroclorotiazida/, reply: 'Tomo hidroclorotiazida todos os dias e mais dois remédios para pressão.' },
      { match: /pressão|pressao/, reply: 'Tenho sentido a pressão mais baixa esta semana.' },
    ],
  },
  {
    id: 'psoriase', title: 'Adolescente com lesões de pele', category: 'Atenção Primária', patient: 'Bia Ferreira', age: 15,
    door: 'Atenda a adolescente com queixa dermatológica. Demonstre acolhimento, investigue repercussões e proponha um plano.',
    scenario: 'Adolescente inicialmente retraída e desconfortável. Compartilha mais quando percebe escuta respeitosa. Não presuma bullying ou sofrimento psicológico.',
    actions: [
      action('welcome', 'Apresentar-se, acolher e construir vínculo', 'Comunicação', 'Adapte linguagem, dê tempo e evite julgamentos.'),
      action('privacy', 'Explicar privacidade, confidencialidade e seus limites', 'Comunicação', 'Converse sobre confidencialidade e situações em que proteção exige compartilhamento.'),
      action('history', 'Investigar início, evolução e sintomas das lesões', 'Anamnese', 'Caracterize lesões, sintomas e impacto cotidiano.'),
      action('triggers', 'Investigar fatores desencadeantes e tratamentos prévios', 'Anamnese', 'Pergunte por gatilhos, história familiar e tratamentos.'),
      action('joints', 'Investigar dor ou rigidez articular', 'Anamnese', 'Sintomas articulares podem exigir avaliação adicional.'),
      action('exam', 'Realizar exame dermatológico respeitoso', 'Exame físico', 'Explique antes de examinar e preserve privacidade.'),
      action('diagnosis', 'Formular hipótese e avaliar gravidade', 'Raciocínio clínico', 'Integre morfologia, extensão e repercussão.'),
      action('impact', 'Investigar escola, relações e impacto emocional sem pressupor', 'Comunicação', 'Pergunte de forma aberta sobre bem-estar e experiências sociais.'),
      action('noncontagious', 'Explicar a condição e que não é contagiosa', 'Orientações', 'Use explicação adequada à idade e corrija estigma com cuidado.'),
      action('plan', 'Definir tratamento proporcional e acompanhamento', 'Conduta', 'Individualize tratamento pela gravidade, idade e preferências.'),
    ],
    patientReplies: [
      { match: /pele|mancha|lesão|coça/, reply: 'Tenho placas que descamam nos cotovelos. Fico meio sem graça de mostrar.' },
      { match: /escola|amigo|colega|bully/, reply: 'Algumas pessoas na escola olham, mas não sei se quero falar disso agora.' },
      { match: /articula|junta|dor/, reply: 'Às vezes meus dedos ficam doloridos de manhã.' },
      { match: /contag|pega/, reply: 'Tenho medo de passar isso para minha família.' },
    ],
  },
  {
    id: 'pressao', title: 'Aferição da pressão arterial', category: 'Habilidades clínicas', patient: 'Roberto Silva', age: 48,
    door: 'Realize e registre uma medida de pressão arterial, explicando o procedimento e interpretando o resultado.',
    scenario: 'Paciente em consulta de rotina. Demonstre preparo, posicionamento, escolha do manguito e registro.',
    actions: [
      action('identify', 'Identificar paciente e explicar a medida', 'Comunicação', 'Confirme identificação e explique a medida.'),
      action('interference', 'Investigar fatores que interferem e permitir repouso', 'Preparação', 'Investigue exercício, cafeína, tabaco, bexiga cheia e repouso conforme protocolo.'),
      action('position', 'Posicionar paciente, costas, pés e braço', 'Execução técnica', 'Use posição sentada, apoio e braço na altura do coração.'),
      action('cuff', 'Selecionar e posicionar manguito adequado', 'Execução técnica', 'Manguito deve corresponder à circunferência do braço e estar bem posicionado.'),
      action('measure', 'Executar medida e registrar valores', 'Execução técnica', 'A simulação apresenta o resultado cadastrado desta variante; não reproduz sons de Korotkoff nem substitui treino presencial.'),
      action('reading', 'Registrar pressão sistólica e diastólica', 'Registro', 'Registre valores, braço, posição e condições relevantes.'),
      action('interpret', 'Interpretar resultado e decidir repetição', 'Raciocínio clínico', 'Interprete no contexto e repita se técnica/resultado indicar.' , 2, false, ['Dentro da faixa esperada neste caso', 'Elevada; confirmar com técnica e contexto', 'Baixa; correlacionar com sintomas'], 'Dentro da faixa esperada neste caso'),
    ],
    patientReplies: [
      { match: /café|cafe|cigarro|exercício|exercicio/, reply: 'Tomei café há meia hora e subi as escadas correndo.' },
    ],
  },
  {
    id: 'imc', title: 'Peso, altura e IMC', category: 'Habilidades clínicas', patient: 'André Costa', age: 32,
    door: 'Faça a avaliação antropométrica, registre as medidas e interprete o resultado com respeito e adequação à população.',
    scenario: 'Adulto não gestante em avaliação preventiva. A fórmula solicitada é IMC = peso (kg) / altura (m)²; outras populações exigem referências próprias.',
    actions: [
      action('explain', 'Orientar paciente e garantir privacidade', 'Comunicação', 'Explique medidas e peça consentimento, respeitando conforto.'),
      action('scale', 'Preparar e conferir balança', 'Preparação', 'Confira superfície, zero e condições do equipamento.'),
      action('weigh', 'Realizar pesagem em condições adequadas', 'Execução técnica', 'Registre peso com precisão e unidade.'),
      action('height', 'Aferir altura com estadiômetro', 'Execução técnica', 'Posicione adequadamente e registre em metros ou centímetros.'),
      action('calculate', 'Calcular IMC', 'Registro', 'A fórmula é peso em kg dividido pela altura em metros ao quadrado.'),
      action('interpret', 'Interpretar conforme população e contexto', 'Raciocínio clínico', 'Classificações adultas não se aplicam automaticamente a crianças, adolescentes, idosos ou gestantes.'),
      action('counsel', 'Orientar com linguagem respeitosa e não estigmatizante', 'Orientações', 'Apresente limitações do IMC e converse sobre saúde sem julgamento.'),
    ],
    patientReplies: [],
  },
];

for (const station of osceStations) {
  const variants = stationVariants[station.id];
  if (variants) station.variants = variants;
  for (const variant of station.variants ?? []) variant.validation ??= 'provisional';
}

export function stationById(id: string) {
  return osceStations.find((station) => station.id === id) ?? osceStations[0]!;
}
