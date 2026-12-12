import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock3, Droplets, Hand, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { facultyOsceTiming, publicStationTasks, tenthPeriodStations, type FacultyOscePhase } from '@/lib/osce-faculty';
import { stationById } from '@/lib/osce';

type Props = { onExit: () => void; onAttempt: (stationId: string, score: number, durationSeconds: number, actionLog: { action_id: string; label: string; category: string; weight: number; critical: boolean; status: string; note: null }[]) => void; initialStationId?: string; saveMessage?: string };
type Action = { id: string; label: string; category: string };
const tasks: Record<string, string[]> = publicStationTasks;
const actions: Record<string, Action[]> = {
  preventivo: [{ id: 'hands', label: 'Higienizar as mãos', category: 'Biossegurança' }, { id: 'questions', label: 'Realizar perguntas pertinentes', category: 'Comunicação' }, { id: 'instrument', label: 'Selecionar materiais e insumos', category: 'Preparação' }, { id: 'introduce', label: 'Introduzir espéculo', category: 'Execução técnica' }, { id: 'collect', label: 'Realizar coleta', category: 'Execução técnica' }, { id: 'remove_speculum', label: 'Retirar espéculo', category: 'Finalização' }, { id: 'counsel', label: 'Orientar paciente', category: 'Orientações' }],
  birads: [{ id: 'viewer', label: 'Consultar o laudo textual disponível', category: 'Interpretação' }, { id: 'classify', label: 'Registrar interpretação do laudo', category: 'Interpretação' }, { id: 'explain', label: 'Explicar achados e limites à paciente', category: 'Comunicação' }, { id: 'next', label: 'Orientar investigação e seguimento conforme achados', category: 'Conduta' }],
  sutura: [{ id: 'hands', label: 'Higienizar as mãos', category: 'Biossegurança' }, { id: 'prepare', label: 'Preparar materiais', category: 'Preparação' }, { id: 'instrument', label: 'Selecionar instrumentos e fio', category: 'Execução técnica' }, { id: 'stitch1', label: 'Realizar primeiro ponto simples', category: 'Execução técnica' }, { id: 'stitch2', label: 'Realizar segundo ponto simples', category: 'Execução técnica' }, { id: 'sharps', label: 'Descartar agulha no Descartex', category: 'Biossegurança' }, { id: 'counsel', label: 'Orientar cuidados domiciliares', category: 'Orientações' }],
  hernia: [{ id: 'hands', label: 'Higienizar as mãos', category: 'Biossegurança' }, { id: 'exam', label: 'Examinar região inguinal', category: 'Exame físico' }, { id: 'diagnosis', label: 'Informar hipótese clínica', category: 'Diagnóstico' }, { id: 'plan', label: 'Definir conduta', category: 'Conduta' }],
  pressao: [{ id: 'hands', label: 'Higienizar as mãos', category: 'Biossegurança' }, { id: 'cuff', label: 'Selecionar manguito e posicioná-lo', category: 'Execução técnica' }, { id: 'measure', label: 'Executar aferição', category: 'Execução técnica' }, { id: 'register', label: 'Registrar resultado', category: 'Registro' }],
  queda: [{ id: 'hands', label: 'Higienizar as mãos', category: 'Biossegurança' }, { id: 'history', label: 'Investigar circunstâncias da queda', category: 'Anamnese' }, { id: 'pressure', label: 'Avaliar pressão arterial', category: 'Habilidades clínicas' }, { id: 'medications', label: 'Revisar medicamentos em uso', category: 'Anamnese' }, { id: 'plan', label: 'Orientar prevenção de novas quedas', category: 'Orientações' }],
};
const contexts: Record<string, string> = {
  preventivo: 'Paciente comparece a uma unidade de saúde para realização do exame preventivo do colo uterino.',
  birads: 'Paciente retorna para conversar sobre um exame de imagem mamária disponibilizado na estação.',
  sutura: 'Paciente apresenta ferimento que requer avaliação e possível sutura simples.',
  hernia: 'Paciente procura atendimento por aumento de volume e desconforto na região inguinal.',
  pressao: 'Paciente comparece para avaliação e registro da pressão arterial.',
  queda: 'Pessoa idosa procura atendimento após uma queda recente em casa.',
};
const duration = (phase: FacultyOscePhase): number => phase === 'reading' ? facultyOsceTiming.readingSeconds : phase === 'execution' ? facultyOsceTiming.executionSeconds : facultyOsceTiming.feedbackSeconds;

export function FacultyOsce({ onExit, onAttempt, initialStationId = 'preventivo', saveMessage = '' }: Props) {
  const [stationId, setStationId] = useState(initialStationId);
  const [circuit, setCircuit] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<FacultyOscePhase>('reading');
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [active, setActive] = useState(false);
  const [finished, setFinished] = useState(false);
  const [hideClock, setHideClock] = useState(true);
  const [quick, setQuick] = useState(false);
  const [restEnabled, setRestEnabled] = useState(false);
  const [restMinutes, setRestMinutes] = useState(7);
  const [rest, setRest] = useState(false);
  const [results, setResults] = useState<{ id: string; score: number }[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [finishedCircuit, setFinishedCircuit] = useState<{ stations: { id: string; score: number }[]; average: number } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bp, setBp] = useState({ systolic: '', diastolic: '' });
  const [communication, setCommunication] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const transitionLock = useRef(false);
  const executionStartedAt = useRef<number | null>(null);

  const station = stationById(stationId);
  const stationActions = actions[stationId] ?? [];
  const completed = useMemo(() => new Set(done), [done]);
  const score = stationActions.length ? Math.round(done.filter((item) => stationActions.some((action) => action.id === item)).length / stationActions.length * 100) : 0;
  const latestProgress = useRef({ done, score, stationActions });
  latestProgress.current = { done, score, stationActions };

  function signal(text: string) {
    setAnnouncement(text);
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 880;
      gain.gain.value = 0.12;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.18);
      oscillator.onended = () => void context.close();
    } catch { setAnnouncement(text); }
  }

  function transition(next: FacultyOscePhase, seconds = duration(next)) {
    transitionLock.current = false;
    if (next === 'execution') executionStartedAt.current = Date.now();
    setPhase(next);
    setRemaining(seconds);
    setDeadline(Date.now() + seconds * 1000);
    setActive(true);
    setFinished(next === 'feedback');
    signal(next === 'reading' ? 'Apito: início da leitura.' : next === 'execution' ? 'Apito: início da execução.' : 'Apito: início da devolutiva.');
  }

  function mark(id: string) {
    if (!active || phase !== 'execution' || finished || completed.has(id)) return;
    setDone((current) => [...current, id]);
  }

  function markInstrumentSelection() {
    if (!active || phase !== 'execution' || finished || completed.has('instrument')) return;
    const useful = stationId === 'preventivo'
      ? selected.includes('espéculo') && selected.some((tool) => tool.includes('espátula') || tool.includes('escova')) && selected.includes('lâmina ou frasco')
      : selected.includes('porta-agulhas') && selected.includes('fio de sutura') && selected.includes('pinça');
    if (useful) setDone((current) => [...current, 'instrument']);
  }

  function recordCommunication() {
    const text = communication.trim();
    if (!text || !active || phase !== 'execution' || finished) return;
    const matching = stationId === 'birads'
      ? /bióps|biops|especial|investiga|suspeit|confirma|encaminh/i.test(text) ? 'explain' : null
      : stationId === 'preventivo'
        ? /pergunta|pergunt|investig|consent|explic|orient|resultad/i.test(text) ? 'questions' : null
        : stationId === 'queda'
          ? /queda|remédio|medic|pressão|preven|hipotensão/i.test(text) ? 'history' : null
          : stationId === 'hernia'
            ? /urgên|urgenc|cirurg|estrang|não force|nao force/i.test(text) ? 'plan' : null
            : /cuidad|infec|retorno|retirar|ponto/i.test(text) ? 'counsel' : null;
    if (matching) mark(matching);
    setCommunication('');
  }

  function startStation(id = stationId) {
    setStationId(id);
    setDone([]);
    setSelected([]);
    setFinishedCircuit(null);
    setBp({ systolic: '', diastolic: '' });
    setCommunication('');
    setRest(false);
    transition('reading', quick ? 10 : duration('reading'));
  }

  function startCircuit() {
    const order = [...tenthPeriodStations].sort(() => Math.random() - 0.5).map((item) => item.station.id);
    setCircuit(order);
    setResults([]);
    setFinishedCircuit(null);
    setIndex(0);
    startStation(order[0]!);
  }

  function finishExecution() {
    if (transitionLock.current || finished || phase !== 'execution') return;
    transitionLock.current = true;
    const current = latestProgress.current;
    const actionLog = current.stationActions.map((action) => ({
      action_id: action.id,
      label: action.label,
      category: action.category,
      weight: 1,
      critical: false,
      status: current.done.includes(action.id) ? 'done' : 'skipped',
      note: null,
    }));
    setResults((items) => [...items, { id: stationId, score: current.score }]);
    onAttempt(stationId, current.score, Math.floor((Date.now() - (executionStartedAt.current ?? Date.now())) / 1000), actionLog);
    transition('feedback', quick ? 10 : duration('feedback'));
  }

  useEffect(() => {
    if (!active || deadline === null) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left !== 0 || transitionLock.current) return;
      if (rest) {
        transitionLock.current = true;
        startStation(circuit[index]!);
      } else if (phase === 'reading') {
        transitionLock.current = true;
        transition('execution', quick ? 30 : duration('execution'));
      } else if (phase === 'execution') finishExecution();
      else {
        transitionLock.current = true;
        setActive(false);
        setDeadline(null);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [active, deadline, phase, rest, quick, circuit, index]);

  function moveNext() {
    const next = index + 1;
    if (next >= circuit.length) {
      const average = results.length ? Math.round(results.reduce((sum, item) => sum + item.score, 0) / results.length) : 0;
      setFinishedCircuit({ stations: results, average });
      setActive(false);
      setDeadline(null);
      setCircuit([]);
      return;
    }
    setIndex(next);
    if (restEnabled && next === 3) {
      setRest(true);
      setActive(true);
      setPhase('feedback');
      setRemaining(restMinutes * 60);
      setDeadline(Date.now() + restMinutes * 60 * 1000);
      transitionLock.current = false;
      signal('Início da rodada de descanso.');
      return;
    }
    startStation(circuit[next]!);
  }

  if (!active && !circuit.length && finishedCircuit) return <main className="page osce-page"><div className="page-heading"><button className="osce-back" onClick={onExit}><ArrowLeft size={15}/> Voltar aos modos OSCE</button><div><span className="tag">RODÍZIO CONCLUÍDO</span><h1>Resumo do OSCE</h1><p className="subtext">Resultado educacional do simulado, não é nota oficial.</p></div></div><article className="osce-door"><h2>Média: {finishedCircuit.average}%</h2>{finishedCircuit.stations.map((item, itemIndex) => <p key={`${item.id}-${itemIndex}`}>Estação {itemIndex + 1}: {stationById(item.id).title} · {item.score}%</p>)}<Button onClick={() => { setFinishedCircuit(null); setCircuit([]); }}>Voltar às configurações</Button></article></main>;

  if (!active && !circuit.length) return <main className="page osce-page">
    <div className="page-heading"><button className="osce-back" onClick={onExit}><ArrowLeft size={15}/> Voltar aos modos OSCE</button><div><span className="tag">10º PERÍODO</span><h1>OSCE fiel à dinâmica da faculdade</h1><p className="subtext">Simulado individual, seis estações: duas de Cirurgia, duas de Ginecologia e duas de MFC/APS.</p></div></div>
    <section className="osce-start-card"><div><h2>Configurações de prova</h2><p>Por estação: 1 min de leitura, até 5 min de execução e 1 min de devolutiva.</p><label className="osce-setting"><input type="checkbox" checked={hideClock} onChange={(event) => setHideClock(event.target.checked)}/>Ocultar cronômetro na execução</label><label className="osce-setting"><input type="checkbox" checked={restEnabled} onChange={(event) => setRestEnabled(event.target.checked)}/>Incluir rodada opcional de descanso após três estações</label>{restEnabled && <label className="osce-setting">Descanso (minutos)<input type="number" min="1" max="30" value={restMinutes} onChange={(event) => setRestMinutes(Math.max(1, Math.min(30, Number(event.target.value))))}/></label>}<label className="osce-setting"><input type="checkbox" checked={quick} onChange={(event) => setQuick(event.target.checked)}/>Demonstração acelerada (10 s / 30 s / 10 s)</label></div><div className="osce-procedure-actions"><Button onClick={startCircuit}>Iniciar OSCE completo</Button><Button variant="outline" onClick={() => startStation()}>Iniciar estação individual</Button></div></section>
    <div className="section-heading mt-7"><div><h2>Estações individuais</h2><p className="subtext">A identificação do caso só é mostrada aqui no menu de escolha.</p></div></div><div className="osce-station-grid">{tenthPeriodStations.map(({ area, station: item }) => <button type="button" className={`osce-station-card ${stationId === item.id ? 'selected' : ''}`} key={item.id} onClick={() => setStationId(item.id)}><span className="tag">{area}</span><strong>{item.title}</strong><span>Prática direcionada ao comando</span></button>)}</div>
  </main>;

  return <main className="page osce-page"><header className="page-heading"><div><button className="osce-back" onClick={onExit}><ArrowLeft size={15}/> Sair do OSCE fiel</button><span className="tag">{circuit.length ? `RODÍZIO ${index + 1}/6` : 'ESTAÇÃO INDIVIDUAL'}</span><h1>{rest ? 'Rodada de descanso' : phase === 'reading' ? 'Leia a folha da estação' : phase === 'execution' ? 'Execute as tarefas' : 'Devolutiva breve'}</h1><p className="subtext">{rest ? 'As informações da próxima estação permanecem ocultas.' : `${phase === 'reading' ? 'Leitura · 60 segundos' : phase === 'execution' ? 'Execução · até 5 minutos' : 'Devolutiva · 60 segundos'}`}</p></div><div className={`osce-timer ${hideClock && phase === 'execution' && !rest ? 'clock-hidden' : ''}`}><Clock3 size={16}/>{hideClock && phase === 'execution' && !rest ? 'Cronômetro oculto' : `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`}</div></header>
    <div className="osce-beep" role="status">🔔 {announcement}</div>
    {saveMessage && phase === 'feedback' && !rest && <p role="status" className="clinical-note">{saveMessage}</p>}
    {rest ? <article className="osce-door"><h2>Descanso</h2><p>O próximo comando será apresentado quando o intervalo terminar.</p></article> : phase !== 'feedback' ? <><article className="osce-door"><span className="tag">{phase === 'reading' ? 'FOLHA DA ESTAÇÃO' : 'CÓPIA DA FOLHA · CONSULTA'}</span><h2>{phase === 'reading' ? station.category : `Estação ${String(index + 1).padStart(2, '0')}`}</h2><p>{contexts[stationId] ?? 'Cenário clínico educacional.'}</p><h3>Tarefas</h3><ol className="faculty-tasks">{(tasks[stationId] ?? ['Avalie o cenário.', 'Execute as ações solicitadas.', 'Finalize e oriente.']).map((task, taskIndex) => <li key={`${stationId}-${taskIndex}`}>{task}</li>)}</ol></article>
    {phase === 'reading' ? <article className="osce-door"><p>Durante a leitura, interações, procedimentos e resultados permanecem bloqueados.</p><Button onClick={() => transition('execution', quick ? 30 : duration('execution'))}>Entrar na estação</Button></article> : <><section className="osce-tools"><div className="flex items-center gap-2"><Hand size={18}/><strong>Recursos e ações</strong></div><p className="subtext">Apenas ações efetivamente registradas contam. A simulação não certifica destreza manual.</p><div className="osce-procedure-actions">{station.patient && <Button variant="outline" disabled={completed.has('hands')} onClick={() => mark('hands')}><Droplets size={15}/>Higienizar as mãos</Button>}{stationActions.filter((item) => item.id !== 'hands').map((item) => <Button variant="outline" key={item.id} disabled={completed.has(item.id)} onClick={() => mark(item.id)}>{completed.has(item.id) ? <Check size={14}/> : <Stethoscope size={14}/>} {item.label}</Button>)}</div>{(stationId === 'preventivo' || stationId === 'sutura') && <><strong>Materiais disponíveis</strong><div className="osce-tool-pills">{(stationId === 'preventivo' ? ['espéculo', 'espátula de Ayre', 'escova endocervical', 'lâmina ou frasco'] : ['porta-agulhas', 'fio de sutura', 'pinça', 'tesoura']).map((tool) => <button type="button" className={`osce-tool-button ${selected.includes(tool) ? 'selected' : ''}`} key={tool} disabled={completed.has('instrument')} onClick={() => setSelected((current) => current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool])}>{selected.includes(tool) ? '✓ ' : '+ '}{tool}</button>)}</div><Button variant="outline" disabled={completed.has('instrument')} onClick={markInstrumentSelection}>Separar materiais</Button></>}<p>Higienização {completed.has('hands') ? 'registrada' : 'não registrada'}{station.patient ? ' · paciente presente' : ''}</p></section>
    {stationId === 'preventivo' && <div className="osce-procedure-actions"><Button variant="outline" disabled={!completed.has('instrument') || completed.has('introduce')} onClick={() => mark('introduce')}>Introduzir espéculo</Button><Button variant="outline" disabled={!completed.has('introduce') || completed.has('collect')} onClick={() => mark('collect')}>Realizar coleta</Button><Button variant="outline" disabled={!completed.has('collect') || completed.has('remove_speculum')} onClick={() => mark('remove_speculum')}>Retirar espéculo</Button></div>}
    {stationId === 'sutura' && <div className="osce-procedure-actions"><Button variant="outline" disabled={!completed.has('instrument') || completed.has('stitch1')} onClick={() => mark('stitch1')}>Realizar ponto simples 1</Button><Button variant="outline" disabled={!completed.has('stitch1') || completed.has('stitch2')} onClick={() => mark('stitch2')}>Realizar ponto simples 2</Button><Button variant="outline" disabled={!completed.has('stitch1') || completed.has('sharps')} onClick={() => mark('sharps')}>Descartar agulha no Descartex</Button></div>}
    {stationId === 'pressao' && <section className="osce-tools"><h3>Registro da aferição simulada</h3><div className="osce-measure-inputs"><label>Sistólica<input type="number" value={bp.systolic} onChange={(event) => setBp((current) => ({ ...current, systolic: event.target.value }))}/></label><label>Diastólica<input type="number" value={bp.diastolic} onChange={(event) => setBp((current) => ({ ...current, diastolic: event.target.value }))}/></label><Button variant="outline" disabled={!bp.systolic || !bp.diastolic || !completed.has('cuff') || completed.has('measure')} onClick={() => { mark('measure'); mark('register'); }}>Registrar PA</Button></div><p>Não reproduz técnica auscultatória, posicionamento real ou sons de Korotkoff.</p></section>}
    {stationId === 'birads' && <section className="osce-viewer"><h3>Visualizador educacional · representação textual</h3><p>Não há mamografia real anexada. Consulte os dados do caso e explique limites do laudo sem inferir confirmação histológica.</p><Button variant="outline" disabled={completed.has('viewer')} onClick={() => mark('viewer')}>Registrar consulta ao laudo</Button></section>}
    {stationId === 'sutura' && <p className="clinical-note">A simulação registra dois pontos e o descarte, mas não avalia destreza manual ou qualidade dos nós.</p>}
    <article className="osce-patient-box"><strong>Paciente simulado · {station.patient}</strong><p>Comunicação escrita pode ser uma tarefa quando o comando solicita explicação ou orientação; não substitui ação física.</p><form className="osce-chat-form" onSubmit={(event) => { event.preventDefault(); recordCommunication(); }}><input aria-label="Fala ou orientação ao paciente" value={communication} onChange={(event) => setCommunication(event.target.value)} placeholder="Digite uma orientação ou pergunta pertinente..." disabled={!active || phase !== 'execution'}/><Button type="submit" variant="outline" disabled={!communication.trim() || !active || phase !== 'execution'}>Registrar comunicação</Button></form></article><Button className="mt-4" onClick={finishExecution}><Check/>Declaro que terminei</Button></>}</> : <article className="osce-door"><h2>Devolutiva breve</h2><h3>Pontos positivos</h3>{stationActions.filter((item) => completed.has(item.id)).slice(0, 3).map((item) => <p key={item.id}>✓ {item.label}</p>)}{!stationActions.some((item) => completed.has(item.id)) && <p>Nenhuma ação de checklist foi registrada.</p>}<h3>Etapas não registradas</h3>{stationActions.filter((item) => !completed.has(item.id)).slice(0, 4).map((item) => <p key={item.id}>• {item.label}</p>)}<p>Desempenho educacional do simulador: {score}%. Não representa nota oficial da faculdade.</p><Button onClick={moveNext}>{circuit.length ? index === circuit.length - 1 ? 'Concluir simulado' : 'Próxima estação' : 'Encerrar estação'}</Button></article>}</main>;
}
