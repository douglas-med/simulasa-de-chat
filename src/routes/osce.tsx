import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock3, ClipboardCheck, Eye, HeartPulse, Image, Mic, MicOff, Scissors, ShieldAlert, Stethoscope, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/components/auth-provider';
import { supabase } from '@/integrations/supabase/client';
import { osceStations, stationById, type OsceMode } from '@/lib/osce';
import { FacultyOsce } from '@/components/medical/faculty-osce';
import '@/components/medical/osce.css';

export const Route = createFileRoute('/osce')({
  validateSearch: (search: Record<string, unknown>): { station?: string } => typeof search['station'] === 'string' ? { station: search['station'] as string } : {},
  head: () => ({ meta: [{ title: 'Treinamento OSCE | Clínica Virtual' }, { name: 'description', content: 'Pratique estações clínicas interativas no modo treinamento ou prova.' }] }),
  component: OscePage,
});

type Log = { actionId: string; status: 'done' | 'partial' | 'wrong' | 'skipped' | 'na'; note?: string };
type Attempt = { id: string; station_title: string; mode: OsceMode; score: number; duration_seconds: number; created_at: string };
const statusLabels = { done: 'Realizado corretamente', partial: 'Realizado parcialmente', wrong: 'Realizado incorretamente', skipped: 'Não realizado', na: 'Não aplicável' } as const;

function OscePage() {
  const { station: stationId } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const [mode, setMode] = useState<OsceMode>('training');
  const [facultyMode, setFacultyMode] = useState(false);
  const [selectedId, setSelectedId] = useState(stationId ?? 'preventivo');
  const station = stationById(selectedId)!;
  const [variant, setVariant] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [logs, setLogs] = useState<Log[]>([]);
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState<{ role: 'patient' | 'student'; text: string }[]>([]);
  const [response, setResponse] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [examOpened, setExamOpened] = useState(false);
  const [aiPending, setAiPending] = useState(false);
  const [aiError, setAiError] = useState('');
  const [recording, setRecording] = useState(false);
  const [voicePending, setVoicePending] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [patientAudio, setPatientAudio] = useState(true);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()); }, []);
  useEffect(() => {
    if (!user) { setAttempts([]); return; }
    void supabase.from('osce_station_sessions').select('id, station_title, mode, score, duration_seconds, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(8).then(({ data }) => setAttempts((data ?? []) as Attempt[]));
  }, [user?.id]);

  useEffect(() => {
    if (!active || finished || mode !== 'exam') return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [active, finished, mode]);

  useEffect(() => {
    if (!stationId) return;
    setSelectedId(stationById(stationId).id);
    setActive(false);
    setFinished(false);
    setLogs([]);
    setSeconds(0);
    setChat([]);
  }, [stationId]);

  const recorded = useMemo(() => new Set(logs.map((item) => item.actionId)), [logs]);
  const score = useMemo(() => {
    const applicable = station.actions.filter((item) => logs.find((entry) => entry.actionId === item.id)?.status !== 'na');
    const max = applicable.reduce((sum, item) => sum + item.weight, 0);
    const earned = applicable.reduce((sum, item) => {
      const log = logs.find((entry) => entry.actionId === item.id);
      return sum + item.weight * (log?.status === 'done' ? 1 : log?.status === 'partial' ? 0.5 : 0);
    }, 0);
    return max ? Math.round((earned / max) * 100) : 0;
  }, [logs, station]);

  function start() {
    setActive(true); setFinished(false); setLogs([]); setSeconds(0); setChat([]); setValues({}); setSelectedTools([]); setExamOpened(false); setMessage(''); setAiError(''); setVoiceError('');
  }
  function record(actionId: string, status: Log['status'], note?: string) {
    setLogs((current) => [...current.filter((entry) => entry.actionId !== actionId), note === undefined ? { actionId, status } : { actionId, status, note }]);
  }
  function perform(actionId: string) {
    const item = station.actions.find((entry) => entry.id === actionId);
    if (!item) return;
    const answer = values[actionId];
    const correct = !item.expected || answer === item.expected;
    record(actionId, correct ? 'done' : 'wrong', answer);
  }
  function buildAiForm(audio?: Blob) {
    const form = new FormData();
    form.set('stationId', station.id);
    form.set('patient', station.patient);
    form.set('scenario', station.variants?.[variant]?.scenario ?? station.scenario);
    form.set('mode', mode);
    form.set('actions', JSON.stringify(station.actions.map((item) => ({ id: item.id, label: item.label, category: item.category }))));
    form.set('completedActionIds', JSON.stringify(logs.map((item) => item.actionId)));
    form.set('messages', JSON.stringify(chat.slice(-29)));
    if (audio) form.set('audio', audio, `recording.${audio.type.includes('mp4') ? 'm4a' : 'webm'}`);
    return form;
  }
  async function playPatientAudio(data: { audio?: string; audioContentType?: string }) {
    if (!data.audio) { setVoiceError('A resposta ficou disponível em texto, mas o áudio está indisponível.'); return; }
    const binary = atob(data.audio);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
    const url = URL.createObjectURL(new Blob([bytes], { type: data.audioContentType ?? 'audio/mpeg' }));
    const player = new Audio(url);
    player.onended = () => URL.revokeObjectURL(url);
    player.onerror = () => URL.revokeObjectURL(url);
    try { await player.play(); } catch { URL.revokeObjectURL(url); }
  }
  function applyAiResult(data: { reply: string; actions?: { id: string; status: Log['status']; evidence: string }[] }, studentMessages: { role: 'patient' | 'student'; text: string }[]) {
    setChat((current) => [...current, { role: 'patient', text: data.reply }]);
    const allowed = new Set(station.actions.map((item) => item.id));
    for (const update of data.actions ?? []) {
      const exactEvidence = studentMessages.some((entry) => entry.role === 'student' && entry.text.includes(update.evidence));
      if (allowed.has(update.id) && !recorded.has(update.id) && exactEvidence && ['done', 'partial', 'wrong'].includes(update.status)) {
        record(update.id, update.status, `Evidência verbal: ${update.evidence}`);
      }
    }
  }
  async function talk() {
    const text = message.trim();
    if (!text || aiPending || voicePending || finished) return;
    const conversation = [...chat, { role: 'student' as const, text }];
    setChat(conversation);
    setMessage('');
    setAiPending(true);
    setAiError('');
    try {
      const { data, error } = await supabase.functions.invoke('osce-coach', { body: { stationId: station.id, patient: station.patient, scenario: station.variants?.[variant]?.scenario ?? station.scenario, mode, actions: station.actions.map((item) => ({ id: item.id, label: item.label, category: item.category })), completedActionIds: logs.map((item) => item.actionId), messages: conversation } });
      if (error) throw new Error(error.message);
      if (typeof data?.reply !== 'string' || !Array.isArray(data?.actions)) throw new Error(data?.error ?? 'A IA retornou uma resposta inválida.');
      applyAiResult(data, conversation);
      if (patientAudio) void playPatientAudioFromText(data.reply);
    } catch (reason) {
      setAiError(reason instanceof Error ? reason.message : 'Não foi possível continuar a conversa com IA.');
      const hit = station.patientReplies.find((item) => item.match.test(text));
      setChat((current) => [...current, { role: 'patient', text: hit?.reply ?? 'A paciente escuta e aguarda que você continue a avaliação.' }]);
    } finally { setAiPending(false); }
  }
  async function playPatientAudioFromText(text: string) {
    try {
      const speechForm = new FormData();
        speechForm.set('stationId', station.id);
        speechForm.set('patient', station.patient);
        speechForm.set('scenario', station.variants?.[variant]?.scenario ?? station.scenario);
        speechForm.set('mode', mode);
        speechForm.set('actions', JSON.stringify(station.actions.map((item) => ({ id: item.id, label: item.label, category: item.category }))));
        speechForm.set('completedActionIds', JSON.stringify(logs.map((item) => item.actionId)));
        speechForm.set('messages', JSON.stringify(chat.slice(-29)));
        speechForm.set('speakOnly', 'true');
      speechForm.set('text', text);
      const { data, error } = await supabase.functions.invoke('osce-coach', { body: speechForm });
      if (error) throw error;
      if (data?.audio) await playPatientAudio(data);
      else setVoiceError('O áudio da resposta está indisponível.');
    } catch { setVoiceError('O áudio da resposta está indisponível.'); }
  }
  async function sendVoice(audio: Blob) {
    setVoicePending(true); setVoiceError('');
    try {
      const { data, error } = await supabase.functions.invoke('osce-coach', { body: buildAiForm(audio) });
      if (error) throw new Error(error.message);
      if (typeof data?.transcript !== 'string' || typeof data?.reply !== 'string') throw new Error(data?.error ?? 'A resposta de voz ficou indisponível.');
      const conversation = [...chat, { role: 'student' as const, text: data.transcript }];
      setChat(conversation);
      applyAiResult(data, conversation);
      await playPatientAudio(data);
    } catch (reason) { setVoiceError(reason instanceof Error ? reason.message : 'Não foi possível processar o áudio.'); }
    finally { setVoicePending(false); }
  }
  async function toggleRecording() {
    if (recording) { setRecording(false); recorderRef.current?.stop(); return; }
    if (voicePending || aiPending || finished) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { setVoiceError('Este navegador não oferece gravação de áudio. Escreva sua mensagem.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (finished) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => { stream.getTracks().forEach((track) => track.stop()); streamRef.current = null; void sendVoice(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })); };
      recorder.start(); setRecording(true); setVoiceError('');
    } catch { setVoiceError('Não foi possível acessar o microfone. Verifique a permissão do navegador.'); }
  }
  async function finish() {
    if (finished || aiPending || voicePending || recording) return;
    setFinished(true);
    setActive(false);
    if (!user) return;
    const durationSeconds = seconds;
    const actionLog = station.actions.map((item) => {
      const entry = logs.find((logged) => logged.actionId === item.id);
      return { action_id: item.id, label: item.label, category: item.category, weight: item.weight, critical: item.critical ?? false, status: entry?.status ?? 'skipped', note: entry?.note ?? null };
    });
    const { data, error } = await supabase.from('osce_station_sessions').insert({ user_id: user.id, station_id: station.id, station_title: station.title, mode, duration_seconds: durationSeconds, score, action_log: actionLog }).select('id, station_title, mode, score, duration_seconds, created_at').single();
    setSaveMessage(error ? 'Não foi possível salvar esta tentativa no histórico.' : 'Tentativa salva no seu histórico OSCE.');
    if (data) setAttempts((current) => [data as Attempt, ...current].slice(0, 8));
  }
  function changeStation(id: string) {
    setSelectedId(id); setVariant(0); setActive(false); setFinished(false); setLogs([]); setSeconds(0); setChat([]); setValues({}); setSelectedTools([]);
    void navigate({ to: '/osce', search: { station: id } });
  }

  if (facultyMode) return <FacultyOsce onExit={() => setFacultyMode(false)} onAttempt={(id, score, durationSeconds, completedActions) => {
    if (!user) return;
    const item = stationById(id);
    const actionLog = item.actions.map((action) => ({ action_id: action.id, label: action.label, category: action.category, weight: action.weight, critical: action.critical ?? false, status: completedActions.includes(action.id) ? 'done' : 'skipped', note: null }));
    void supabase.from('osce_station_sessions').insert({ user_id: user.id, station_id: id, station_title: item.title, mode: 'exam', duration_seconds: durationSeconds, score, action_log }).select('id, station_title, mode, score, duration_seconds, created_at').single().then(({ data, error }) => {
      setSaveMessage(error ? 'Não foi possível salvar esta tentativa no histórico.' : 'Tentativa OSCE salva no histórico.');
      if (data) setAttempts((current) => [data as Attempt, ...current].slice(0, 8));
    });
  }} initialStationId={selectedId} />;

  if (!active) return <main className="page osce-page">
    <div className="page-heading"><div><div className="flex items-center gap-2"><span className="env-icon"><Stethoscope/></span><span className="tag">TREINAMENTO PRÁTICO</span></div><h1 className="mt-3">Estações OSCE</h1><p className="subtext">Pratique ações em sequência, com registro de desempenho e feedback por competência.</p></div></div>
    <section className="osce-mode-row"><button type="button" onClick={() => { setMode('training'); setFacultyMode(false); }} className={`osce-mode ${mode === 'training' ? 'selected' : ''}`}><HeartPulse/><span><strong>Modo treinamento</strong><small>Orientações após cada etapa, sem pressão de tempo.</small></span></button><button type="button" onClick={() => setFacultyMode(true)} className="osce-mode"><Clock3/><span><strong>OSCE fiel · 10º período</strong><small>Simulado em rodízio: 1 minuto de leitura, 5 minutos de execução e 1 minuto de devolutiva por estação.</small></span></button><button type="button" onClick={() => { setMode('exam'); setFacultyMode(false); }} className={`osce-mode ${mode === 'exam' ? 'selected' : ''}`}><ClipboardCheck/><span><strong>Modo prova anterior</strong><small>Modo de estação com registro manual e cronômetro crescente.</small></span></button></section>
    <div className="section-heading mt-7"><div><h2>Escolha uma estação</h2><p className="subtext">Conteúdos educacionais baseados nas pistas compartilhadas; não confirmam a próxima prova.</p></div><span className="tag">{osceStations.length} estações</span></div>
    <div className="osce-station-grid">{osceStations.map((item, index) => <button className={`osce-station-card ${selectedId === item.id ? 'selected' : ''}`} key={item.id} onClick={() => changeStation(item.id)}><span className="tag">{mode === 'exam' ? 'Estação OSCE' : item.category}</span><strong>{mode === 'exam' ? `Estação ${String(index + 1).padStart(2, '0')}` : item.title}</strong><span>{mode === 'exam' ? 'Caso clínico reservado' : `${item.actions.length} ações avaliáveis`}</span></button>)}</div>
    <section className="osce-start-card mt-6"><div><span className="tag">{mode === 'exam' ? 'Estação OSCE' : station.category}</span><h2 className="mt-2">{mode === 'exam' ? 'Estação selecionada' : station.title}</h2><p>{mode === 'exam' ? 'Leia as instruções da porta e conduza o atendimento. Diagnóstico e critérios de avaliação ficam reservados até a finalização.' : station.door}</p></div>{station.variants && <label className="osce-variant">Variação clínica<select value={variant} onChange={(event) => setVariant(Number(event.target.value))}>{station.variants.map((item, index) => <option key={item.label} value={index}>{mode === 'exam' ? `Variação ${String.fromCharCode(65 + index)}` : item.label}</option>)}</select></label>}<Button onClick={start}><ClipboardCheck/>Iniciar {mode === 'exam' ? 'estação de prova' : 'treinamento'}</Button></section>
<p className="clinical-note mt-5">A simulação digital registra decisões e sequência, mas não certifica habilidade manual. Critérios educacionais iniciais dependem de revisão docente e validação clínica; versões vigentes e protocolos locais não foram verificados pelo aplicativo.</p>{attempts.length > 0 && <section className="osce-history mt-7"><div className="section-heading"><div><h2>Tentativas recentes</h2><p className="subtext">Seu histórico individual de prática OSCE.</p></div></div><div className="osce-history-list">{attempts.map((attempt) => <div className="osce-history-row" key={attempt.id}><strong>{attempt.station_title}</strong><span>{attempt.mode === 'exam' ? 'Prova' : 'Treinamento'}</span><span>{attempt.score}%</span><small>{new Date(attempt.created_at).toLocaleDateString('pt-BR')} · {Math.ceil(attempt.duration_seconds / 60)} min</small></div>)}</div></section>}</main>;

  const currentScenario = station.variants?.[variant]?.scenario ?? station.scenario;
  const categories = [...new Set(station.actions.map((item) => item.category))];
  const completeCount = logs.filter((item) => item.status === 'done').length;
  const competencyScores = categories.map((category) => { const items = station.actions.filter((item) => item.category === category && logs.find((entry) => entry.actionId === item.id)?.status !== 'na'); const total = items.reduce((sum, item) => sum + item.weight, 0); const earned = items.reduce((sum, item) => { const status = logs.find((entry) => entry.actionId === item.id)?.status; return sum + item.weight * (status === 'done' ? 1 : status === 'partial' ? 0.5 : 0); }, 0); return { category, score: total ? Math.round(earned / total * 100) : null }; });
  const sequenceIssues = station.id === 'preventivo' && recorded.has('remove_speculum') && !recorded.has('collect') ? ['O espéculo foi retirado antes da coleta; revise a sequência do procedimento.'] : [];
  const selectedStatus: Log['status'][] = ['done', 'partial', 'wrong', 'skipped', 'na'];
  return <main className="page osce-page">
    <div className="page-heading"><div><button className="osce-back" onClick={finish}><ArrowLeft size={15}/> Sair da estação</button><h1 className="mt-2">{mode === 'exam' ? 'Estação OSCE' : station.title}</h1><p className="subtext">{mode === 'exam' ? 'Modo prova' : `${station.category} · Modo treinamento`}</p></div><div className="osce-timer"><Clock3 size={16}/>{Math.floor(seconds / 60).toString().padStart(2, '0')}:{(seconds % 60).toString().padStart(2, '0')}</div></div>
    <div className="osce-layout"><section className="osce-main-column">
      <article className="osce-door"><span className="tag">INSTRUÇÕES DA ESTAÇÃO</span><p>{station.door}</p><div className="osce-scenario">{mode === 'exam' ? 'Investigue o caso por meio de entrevista, exame e ações disponíveis. Os achados são apresentados conforme você os solicita.' : currentScenario}</div></article>
      {(station.id === 'birads' || station.id === 'volvo') && <article className="osce-viewer"><div className="flex items-center gap-2"><Image/><strong>{mode === 'exam' ? 'Visualizador de exame' : station.id === 'birads' ? 'Visualizador demonstrativo' : 'Exames do cenário'}</strong></div><p>{mode === 'exam' ? 'Use este controle para registrar que revisou o exame do cenário. Nenhuma imagem diagnóstica real foi anexada.' : station.id === 'birads' ? 'Não há mamografia validada e autorizada neste projeto. Esta área serve para registrar que o estudante abriu o visualizador; não exibe imagem diagnóstica simulada como real.' : 'Use o visualizador para abrir uma descrição textual educacional; não há imagem diagnóstica real neste cenário.'}</p><Button size="sm" variant="outline" onClick={() => { setExamOpened(true); record(station.id === 'birads' ? 'viewer' : 'tests', 'done'); }}>Abrir / revisar exame</Button>{examOpened && <p className="osce-exam-finding">{mode === 'exam' ? 'Exame liberado para avaliação do estudante.' : station.id === 'birads' ? 'Laudo textual do cenário: achado altamente suspeito, categoria BI-RADS 5. Não é imagem diagnóstica.' : variant === 0 ? 'Descrição do caso: imagem compatível com volvo de sigmoide, sem achados descritos de isquemia ou perfuração.' : variant === 1 ? 'Descrição do caso: achados que levantam suspeita de isquemia intestinal; avalie em contexto clínico.' : 'Descrição do caso: ar livre e sinais compatíveis com perfuração/peritonite.'}</p>}</article>}
      <article className="osce-patient-box"><div className="flex items-center gap-3"><span className="avatar"><UserRound size={17}/></span><div><strong>{station.patient}</strong><div className="text-xs text-muted-foreground">Paciente simulado · {station.age} anos · IA educacional</div></div></div><div className="osce-chat">{chat.length ? chat.map((entry, index) => <div className={`osce-chat-line ${entry.role}`} key={`${index}-${entry.text}`}><span>{entry.role === 'student' ? 'Você' : station.patient}</span>{entry.text}</div>) : <p className="subtext">Converse com a paciente. A IA marca somente ações que você verbalizar explicitamente; ações práticas precisam ser registradas ao executá-las.</p>}{(aiPending || voicePending) && <p className="subtext">A paciente está respondendo e analisando suas ações…</p>}{aiError && <p role="alert" className="text-sm text-destructive">{aiError}</p>}{voiceError && <p role="alert" className="text-sm text-destructive">{voiceError}</p>}</div><form className="osce-chat-form" onSubmit={(event) => { event.preventDefault(); void talk(); }}><input aria-label="Converse com o paciente" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Pergunte ou explique ao paciente…" disabled={aiPending || voicePending || finished || recording}/><Button type="button" size="icon" variant={recording ? 'destructive' : 'outline'} title={recording ? 'Parar gravação' : 'Falar com o paciente'} aria-label={recording ? 'Parar gravação' : 'Falar com o paciente'} disabled={aiPending || voicePending || finished} onClick={() => void toggleRecording()}>{recording ? <MicOff size={16}/> : <Mic size={16}/>}</Button><Button type="submit" size="sm" disabled={!message.trim() || aiPending || voicePending || finished || recording}>{aiPending ? 'Aguarde…' : 'Enviar'}</Button></form><label className="osce-audio-toggle"><input type="checkbox" checked={patientAudio} onChange={(event) => setPatientAudio(event.target.checked)}/>Ouvir resposta falada do paciente</label></article>
      <article className="osce-actions"><div className="section-heading"><div><h2>Ações da estação</h2><p className="subtext">A IA registra apenas o que foi verbalizado com evidência; ações práticas devem ser registradas ao executá-las.</p></div><Badge variant="secondary">{completeCount}/{station.actions.length}</Badge></div>
        {categories.map((category) => <div className="osce-action-group" key={category}>{mode === 'training' && <h3>{category}</h3>}{station.actions.filter((item) => item.category === category).map((item) => { const actionIndex = station.actions.indexOf(item); const log = logs.find((entry) => entry.actionId === item.id); return <div className={`osce-action-row ${log ? `status-${log.status}` : ''}`} key={item.id}><div className="osce-action-copy"><strong>{mode === 'exam' ? `Etapa ${String(actionIndex + 1).padStart(2, '0')}` : item.label}{mode === 'training' && item.critical && <span className="critical-label"><ShieldAlert size={12}/>Crítico</span>}</strong>{mode === 'training' && <small>{log ? item.tip : 'Registre esta etapa após realizá-la.'}</small>}{item.options && <select aria-label={mode === 'exam' ? `Escolha da etapa ${actionIndex + 1}` : item.label} disabled={finished} value={values[item.id] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, [item.id]: event.target.value }))}><option value="">Selecionar resultado…</option>{item.options.map((option) => <option key={option}>{option}</option>)}</select>}</div><div className="osce-action-buttons">{selectedStatus.map((status) => <button key={status} type="button" disabled={finished} className={log?.status === status ? 'active' : ''} aria-label={`${statusLabels[status]}: ${mode === 'exam' ? `etapa ${actionIndex + 1}` : item.label}`} title={statusLabels[status]} onClick={() => record(item.id, status, values[item.id])}>{status === 'done' ? <Check size={14}/> : status === 'partial' ? '½' : status === 'wrong' ? '×' : status === 'na' ? 'N/A' : '—'}</button>)}{item.options && !recorded.has(item.id) && <Button size="sm" variant="outline" disabled={!values[item.id]} onClick={() => perform(item.id)}>{mode === 'exam' ? 'Registrar decisão' : 'Registrar escolha'}</Button>}</div></div>; })}</div>)}
      </article>
      {station.id === 'preventivo' && <article className="osce-tools"><div className="flex items-center gap-2"><Stethoscope size={18}/><strong>Procedimento preventivo · sequência interativa</strong></div><p className="subtext">Selecione os materiais e registre cada etapa efetivamente realizada. A etapa de remoção só aparece após a coleta.</p><div className="osce-tool-pills">{['Espéculo adequado', 'Espátula de Ayre', 'Escova endocervical', 'Lâmina ou frasco identificado'].map((tool) => <button type="button" className={`osce-tool-button ${selectedTools.includes(tool) ? 'selected' : ''}`} key={tool} onClick={() => setSelectedTools((current) => current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool])}>{selectedTools.includes(tool) ? '✓ ' : '+ '}{tool}</button>)}</div><div className="osce-procedure-actions"><Button variant="outline" disabled={!selectedTools.includes('Espéculo adequado') || finished} onClick={() => record('speculum', 'done')}>Introduzir e visualizar colo</Button><Button variant="outline" disabled={!recorded.has('speculum') || !selectedTools.some((tool) => tool.startsWith('Espátula') || tool.startsWith('Escova')) || finished} onClick={() => { record('collect', 'done'); record('sample', selectedTools.includes('Lâmina ou frasco identificado') ? 'done' : 'skipped'); }}>Coletar e acondicionar amostra</Button><Button variant="outline" disabled={!recorded.has('collect') || finished} onClick={() => record('remove_speculum', 'done')}>Retirar espéculo</Button></div><p className="subtext">Espéculo retirado: {recorded.has('remove_speculum') ? 'sim' : 'não'}.</p></article>}
      {station.id === 'pressao' && <article className="osce-tools"><div className="flex items-center gap-2"><HeartPulse size={18}/><strong>Registro da medida</strong></div><div className="osce-measure-inputs"><label>Sistólica (mmHg)<input type="number" min="0" value={values['systolic'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, systolic: event.target.value }))}/></label><label>Diastólica (mmHg)<input type="number" min="0" value={values['diastolic'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, diastolic: event.target.value }))}/></label><Button variant="outline" onClick={() => { if (values['systolic'] && values['diastolic']) record('reading', 'done', `${values['systolic']}/${values['diastolic']} mmHg`); }}>Registrar PA</Button></div><p className="subtext">A prática digital não reproduz ausculta ou sons de Korotkoff.</p></article>}
      {station.id === 'imc' && <article className="osce-tools"><div className="flex items-center gap-2"><HeartPulse size={18}/><strong>Registro antropométrico</strong></div><div className="osce-measure-inputs"><label>Peso (kg)<input type="number" min="0" step="0.1" value={values['weight'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, weight: event.target.value }))}/></label><label>Altura (m)<input type="number" min="0" step="0.01" value={values['height'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, height: event.target.value }))}/></label><div className="osce-bmi">IMC {values['weight'] && values['height'] && Number(values['height']) > 0 ? (Number(values['weight']) / Number(values['height']) ** 2).toFixed(1) : '—'}</div><Button variant="outline" onClick={() => { if (values['weight'] && values['height'] && Number(values['height']) > 0) { record('weigh', 'done', `${values['weight']} kg`); record('height', 'done', `${values['height']} m`); record('calculate', 'done', (Number(values['weight']) / Number(values['height']) ** 2).toFixed(1)); } }}>Registrar medidas</Button></div><p className="subtext">Cálculo mostrado sem classificação automática. Interpretação exige referência adequada à população.</p></article>}
    </section><aside className="osce-aside"><div className="patient-panel"><span className="tag">PROGRESSO</span><div className="osce-progress-score">{finished ? `${score}%` : `${completeCount}/${station.actions.length}`}</div><p className="subtext">{finished ? 'Pontuação educacional ponderada' : 'Ações registradas corretamente'}</p>{finished && <div className="osce-feedback"><h3>Feedback da estação</h3>{saveMessage && <small>{saveMessage}</small>}<p>{score >= 80 ? 'Boa execução. Revise as etapas marcadas como parciais, incorretas ou não realizadas.' : 'Revise as etapas críticas e repita a estação para consolidar a sequência.'}</p>{station.variants && <p>Variação: {station.variants[variant]?.label}</p>}{station.id === 'birads' && logs.find((entry) => entry.actionId === 'classify')?.note === 'BI-RADS 5' && <p>Classificação registrada: BI-RADS 5. Explique que indica elevada suspeita e que não confirma malignidade sem confirmação diagnóstica.</p>}{competencyScores.map((item) => <div className="osce-feedback-item" key={item.category}><strong>{item.category}</strong><small>{item.score === null ? 'Sem itens aplicáveis' : `${item.score}% da competência`}</small></div>)}{sequenceIssues.map((issue) => <div className="critical-label" key={issue}><ShieldAlert size={12}/>{issue}</div>)}{station.actions.map((item) => { const log = logs.find((entry) => entry.actionId === item.id); return <div className="osce-feedback-item" key={item.id}><strong>{log?.status === 'done' ? '✓' : log?.status === 'partial' ? '½' : '!' } {item.label}</strong><small>{log ? statusLabels[log.status] : 'Não realizado'}{log?.note ? ` · ${log.note}` : ''}</small>{log?.status !== 'done' && <small>{item.critical ? 'ERRO RELEVANTE / CRÍTICO · ' : ''}{item.tip}</small>}</div>; })}</div>}{!finished && <><div className="osce-rule"/><strong className="text-sm">Modo {mode === 'exam' ? 'prova' : 'treinamento'}</strong><p className="subtext">{mode === 'exam' ? 'As orientações e o feedback ficam ocultos até a finalização.' : 'Orientações aparecem após registrar cada ação.'}</p><Button className="w-full mt-3" onClick={finish} disabled={aiPending || voicePending || recording}><Check/>Finalizar estação</Button></>}</div><div className="osce-note"><Eye size={16}/><p>{mode === 'exam' ? 'Diagnóstico, checklist e conduta esperada não são exibidos antes de finalizar.' : 'Estação e checklist são critérios educacionais iniciais; revise as referências clínicas atuais.'}</p></div></aside></div>
  </main>;
}
