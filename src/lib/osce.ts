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
export type OsceStation = {
  id: string;
  title: string;
  category: OsceCategory;
  patient: string;
  age: number;
  door: string;
  scenario: string;
  variants?: { label: string; scenario: string }[];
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
      action('remove_speculum', 'Retirar o espéculo antes de concluir', 'Finalização', 'Etapa obrigatória de encerramento: retire o espéculo com visualização e cuidado.', 3, true),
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
    scenario: 'Paciente retorna para conversar sobre um exame mamário suspeito. Nenhuma imagem diagnóstica validada foi fornecida neste aplicativo; use o caso como exercício de comunicação e raciocínio, não como interpretação de imagem real.',
    actions: [
      action('identity', 'Apresentar-se, confirmar identidade e acolher', 'Comunicação', 'Confirme identidade e pergunte o que a paciente já entendeu.'),
      action('viewer', 'Abrir visualizador / conferir identificação do exame', 'Interpretação', 'O visualizador demonstra fluxo; não há mamografia clínica anexada ou validada neste app.'),
      action('history', 'Investigar sintomas e antecedentes mamários', 'Anamnese', 'Pergunte sobre nódulo, sintomas, antecedentes e exames anteriores.'),
      action('classify', 'Registrar classificação radiológica', 'Interpretação', 'Selecione uma categoria BI-RADS, sem equiparar suspeita a confirmação histológica.', 2, false, ['BI-RADS 1', 'BI-RADS 2', 'BI-RADS 3', 'BI-RADS 4', 'BI-RADS 5', 'BI-RADS 6'], 'BI-RADS 5'),
      action('explain', 'Explicar resultado com clareza e sem afirmar câncer confirmado', 'Comunicação', 'BI-RADS 5 indica achado altamente suspeito; não confirma câncer sem diagnóstico tecidual.' , 3, true),
      action('next', 'Planejar encaminhamento e confirmação diagnóstica', 'Conduta', 'Organize avaliação especializada e investigação tecidual conforme fluxo local.'),
      action('empathy', 'Verificar dúvidas, oferecer apoio e combinar seguimento', 'Comunicação', 'Use linguagem simples, acolha emoções e confirme compreensão.'),
    ],
    patientReplies: [
      { match: /resultado|exame|mamografia/, reply: 'No laudo diz que encontraram algo suspeito. Isso quer dizer que eu tenho câncer?' },
      { match: /medo|preocup|ansiosa/, reply: 'Estou muito preocupada e com medo do que pode acontecer.' },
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
      action('stitch1', 'Executar primeiro ponto simples', 'Execução técnica', 'Aproxime as bordas sem tensão excessiva e registre a execução do primeiro ponto.'),
      action('stitch2', 'Executar segundo ponto simples', 'Execução técnica', 'A quantidade realizada é registrada como ação, não substitui avaliação presencial.'),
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
      action('measure', 'Executar medida e registrar valores', 'Execução técnica', 'A simulação registra a etapa, não reproduz sons de Korotkoff nem substitui treino presencial.'),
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

export function stationById(id: string) {
  return osceStations.find((station) => station.id === id) ?? osceStations[0]!;
}
