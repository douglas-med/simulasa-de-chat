export type EnvironmentId = 'ubs' | 'osc' | 'emergencia';
export const environments = [
 { id:'ubs', name:'UBS', fullName:'Unidade Básica de Saúde', description:'O primeiro contato faz a diferença. Pratique o cuidado integral e a atenção primária.', level:'Atenção primária', duration:'15–20 min', patient:'Ana Martins', age:42, complaint:'Dor de cabeça recorrente', opening:'Olá, doutor(a). Tenho sentido muita dor de cabeça nos últimos dias. Vim porque está começando a atrapalhar meu trabalho.' },
 { id:'osc', name:'OSC', fullName:'Organização da Sociedade Civil', description:'Um olhar além dos sintomas. Desenvolva um atendimento próximo e humanizado.', level:'Cuidado comunitário', duration:'15–25 min', patient:'José Santos', age:58, complaint:'Cansaço e dificuldade para dormir', opening:'Bom dia. Tenho me sentido muito cansado e não consigo dormir direito. Gostaria de conversar sobre isso.' },
 { id:'emergencia', name:'Emergência', fullName:'Pronto atendimento', description:'Cada decisão importa. Exercite seu raciocínio clínico em situações de urgência.', level:'Urgência e emergência', duration:'10–15 min', patient:'Carlos Ferreira', age:51, complaint:'Dor no peito', opening:'Doutor(a), estou com uma dor no peito desde esta manhã e estou preocupado. Pode me ajudar?' },
] as const;
export function getEnvironment(id: string) { return environments.find(env=>env.id===id) ?? environments[0]; }
export function patientReply(message:string, id:EnvironmentId) {
 const text=message.toLocaleLowerCase('pt-BR');
 if (/nome|idade/.test(text)) { const env=getEnvironment(id); return `Meu nome é ${env.patient} e tenho ${env.age} anos.`; }
 if (/tempo|quando|começ|inicio|início/.test(text)) return id==='emergencia'?'Começou hoje de manhã, há umas duas horas.':'Começou há cerca de uma semana. No começo era mais leve.';
 if (/medic|remédio|alerg/.test(text)) return 'Não tenho alergias conhecidas. Não comecei nenhum medicamento novo recentemente.';
 if (/dor|sintoma|sente|sentindo/.test(text)) return id==='ubs'?'É uma dor na testa, que vai e volta. Parece piorar no fim do dia.':id==='osc'?'Sinto bastante cansaço durante o dia. À noite fico pensando nos problemas e demoro para dormir.':'É uma sensação de aperto no peito. Estou bastante preocupado com isso.';
 return 'Entendi, doutor(a). Pode me fazer mais perguntas? Quero explicar melhor o que estou sentindo.';
}
export const demoSessions = [
 { id:'demo-1', name:'Cefaleia na atenção primária', environment:'UBS', date:'10 dez, 2026', duration:'18 min', score:92 },
 { id:'demo-2', name:'Acolhimento e escuta ativa', environment:'OSC', date:'09 dez, 2026', duration:'22 min', score:88 },
 { id:'demo-3', name:'Avaliação de dor torácica', environment:'Emergência', date:'08 dez, 2026', duration:'14 min', score:85 },
];
export const skills = [{name:'Anamnese',value:85},{name:'Raciocínio clínico',value:72},{name:'Comunicação',value:92}];
