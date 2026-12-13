import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Clock3, HeartPulse, Image, ShieldAlert, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useAuth } from '@/components/auth-provider';
import { supabase } from '@/integrations/supabase/client';
import { functionErrorMessage } from '@/lib/functionError';
import { speakText, stopSpeech, type SpeechClip } from '@/lib/speech';
import { osceStations, stationById, type OsceMode } from '@/lib/osce';
import { buildEvaluatorContext, buildPatientContext } from '@/lib/osce-patient-context';
import { selectNextVariantIndex } from '@/lib/osce-variants';
import { calculateOsceScore, canCompleteOsceAction, isOsceAnswerCorrect } from '@/lib/osce-attempt';
import { getClinicalResult } from '@/lib/osce-clinical-results';
import { FacultyOsce } from '@/components/medical/faculty-osce';
import { assessVolvoAttempt } from '@/lib/osce-volvo-assessment';
import { safeVolvoReply } from '@/lib/osce-volvo-dialogue';
import { OsceVolvoActions } from '@/components/medical/osce-volvo-actions';
import { OsceVolvoRadiology } from '@/components/medical/osce-volvo-radiology';
import { OsceChat, type ChatLine } from '@/components/medical/osce-chat';
import { OscePicker } from '@/components/medical/osce-picker';
import { OsceResults } from '@/components/medical/osce-results';
import { formatClock, statusLabels, type Attempt, type Log } from '@/components/medical/osce-types';
import '@/components/medical/osce.css';

export const Route = createFileRoute('/osce')({
  validateSearch: (search: Record<string, unknown>): { station?: string } => typeof search['station'] === 'string' ? { station: search['station'] as string } : {},
  head: () => ({ meta: [{ title: 'Treinamento OSCE | Clínica Virtual' }, { name: 'description', content: 'Pratique estações clínicas interativas no modo treinamento ou prova.' }] }),
  component: OscePage,
});

const statusOrder: Log['status'][] = ['done', 'partial', 'wrong', 'skipped'];

function OscePage() {
  const { station: stationId } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const [mode, setMode] = useState<OsceMode>('training');
  const [facultyMode, setFacultyMode] = useState(false);
  const [selectedId, setSelectedId] = useState(stationId ?? 'preventivo');
  const station = stationById(selectedId)!;
  const isVolvo = station.id === 'volvo';
  const [variant, setVariant] = useState(-1);
  const [variantUsage, setVariantUsage] = useState<Record<string, number[]>>({});
  const [historicalVariantUsage, setHistoricalVariantUsage] = useState<Record<string, number[]>>({});
  const activeVariantIndex = variant >= 0 ? variant : 0;
  const currentVariant = station.variants?.[activeVariantIndex];
  const currentPatient = currentVariant?.patient ?? station.patient;
  const currentAge = currentVariant?.age ?? station.age;
  const [seconds, setSeconds] = useState(0);
  const [logs, setLogs] = useState<Log[]>([]);
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState<ChatLine[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [historyMessage, setHistoryMessage] = useState('');
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [examOpened, setExamOpened] = useState(false);
  const [radiographRequested, setRadiographRequested] = useState(false);
  const [clinicalResults, setClinicalResults] = useState<Record<string, { label: string; content: string; source: string }>>({});
  const [aiPending, setAiPending] = useState(false);
  const [aiError, setAiError] = useState('');
  const [evaluationError, setEvaluationError] = useState('');
  const [evaluationPending, setEvaluationPending] = useState(false);
  const [examError, setExamError] = useState('');
  const [recording, setRecording] = useState(false);
  const [voicePending, setVoicePending] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [patientAudio, setPatientAudio] = useState(true);
  const [panel, setPanel] = useState('checklist');
  const [confirm, setConfirm] = useState<'finish' | 'exit' | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()); stopSpeech(); }, []);
  useEffect(() => {
    if (!user) { setAttempts([]); setHistoryMessage(''); setHistoricalVariantUsage({}); return; }
    void supabase.from('osce_station_sessions').select('id, station_id, station_title, mode, score, duration_seconds, created_at, action_log').eq('user_id', user.id).order('created_at', { ascending: false }).limit(250).then(({ data, error }) => {
      if (error) {
        setHistoryMessage('Não foi possível carregar o histórico de tentativas.');
        return;
      }
      setHistoryMessage('');
      const rows = (data ?? []) as (Attempt & { station_id: string })[];
      setAttempts(rows.slice(0, 250));
      setHistoricalVariantUsage(() => {
        const next: Record<string, number[]> = {};
        for (const station of osceStations) {
          const variants = station.variants ?? [];
          if (!variants.length) continue;
          const counts = Array.from({ length: variants.length }, () => 0);
          for (const row of rows) {
            if (!row.station_id.startsWith(`${station.id}:`)) continue;
            const index = Number(row.station_id.slice(station.id.length + 1));
            if (Number.isInteger(index) && index >= 0 && index < counts.length) counts[index] = (counts[index] ?? 0) + 1;
          }
          next[`${station.id}:${user.id}`] = counts;
        }
        return next;
      });
    });
  }, [user?.id]);

  useEffect(() => {
    if (!active || finished || finalizing) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [active, finished, finalizing]);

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
  const scoredLogs = logs;
  const score = useMemo(() => {
    const applicable = station.actions.filter((item) => !currentVariant?.nonApplicableActions?.includes(item.id) && scoredLogs.find((entry) => entry.actionId === item.id)?.status !== 'na');
    if (station.id === 'volvo') return calculateOsceScore(station, currentVariant, scoredLogs);
    if (mode === 'exam') {
      return applicable.length ? Math.round((applicable.filter((item) => scoredLogs.some((entry) => entry.actionId === item.id)).length / applicable.length) * 100) : 0;
    }
    const max = applicable.reduce((sum, item) => sum + item.weight, 0);
    const earned = applicable.reduce((sum, item) => {
      const log = scoredLogs.find((entry) => entry.actionId === item.id);
      return sum + item.weight * (log?.status === 'done' ? 1 : log?.status === 'partial' ? 0.5 : 0);
    }, 0);
    return max ? Math.round((earned / max) * 100) : 0;
  }, [currentVariant, mode, scoredLogs, station]);

  function resetAttempt() {
    setActive(true); setFinished(false); setLogs([]); setSeconds(0); setChat([]); setValues({}); setSelectedTools([]); setExamOpened(false); setRadiographRequested(false); setClinicalResults({}); setMessage(''); setAiError(''); setEvaluationError(''); setExamError(''); setVoiceError(''); setSaveMessage(''); setPanel('checklist'); setConfirm(null);
  }
  function chooseNextVariant(previousIndex = activeVariantIndex) {
    const count = station.variants?.length ?? 0;
    if (!count) return -1;
    if (count === 1) return 0;
    const key = `${station.id}:${user?.id ?? 'guest'}`;
    const localCounts = variantUsage[key] ?? Array.from({ length: count }, () => 0);
    const historicalCounts = historicalVariantUsage[key] ?? Array.from({ length: count }, () => 0);
    return selectNextVariantIndex(count, localCounts.map((used, index) => used + (historicalCounts[index] ?? 0)), previousIndex);
  }
  function noteVariantUse(index: number) {
    const count = station.variants?.length ?? 0;
    if (index < 0 || !count) return;
    const key = `${station.id}:${user?.id ?? 'guest'}`;
    setVariantUsage((current) => {
      const counts = [...(current[key] ?? Array.from({ length: count }, () => 0))];
      counts[index] = (counts[index] ?? 0) + 1;
      return { ...current, [key]: counts };
    });
  }
  function start() {
    const chosen = mode === 'exam' || variant < 0 ? chooseNextVariant(variant) : variant;
    if (chosen < 0 && station.variants?.length) {
      setExamError('Não foi possível selecionar uma variante para esta estação.');
      return;
    }
    if (chosen >= 0) setVariant(chosen);
    setExamError('');
    resetAttempt();
    noteVariantUse(chosen);
  }
  function retryCase() {
    resetAttempt();
    noteVariantUse(activeVariantIndex);
  }
  function newCaseSameTheme() {
    if ((station.variants?.length ?? 0) < 2 || active && !finished) return;
    const nextVariant = chooseNextVariant();
    if (nextVariant < 0) return;
    setVariant(nextVariant);
    resetAttempt();
    noteVariantUse(nextVariant);
  }
  function record(actionId: string, status: Log['status'], note?: string) {
    const notApplicable = currentVariant?.nonApplicableActions?.includes(actionId) ?? false;
    if (notApplicable && mode !== 'exam') return;
    if (status === 'done' && !notApplicable && !canCompleteOsceAction(station.id, actionId, logs)) {
      setExamError('Registre primeiro as etapas necessárias desta sequência.');
      return;
    }
    if (status === 'done' && station.id === 'volvo' && actionId === 'viewer' && !radiographRequested) {
      setExamError('Solicite a radiografia antes de acessá-la.');
      return;
    }
    if (status === 'done' && mode === 'training' && station.id === 'preventivo' && actionId === 'position' && !selectedTools.includes('Espéculo adequado')) {
      setExamError('Selecione o espéculo adequado na aba Materiais e exames antes de posicionar para o procedimento.');
      return;
    }
    if (status === 'done' && station.id === 'preventivo') {
      const hasCollectionTool = selectedTools.some((tool) => tool.startsWith('Espátula') || tool.startsWith('Escova'));
      const hasSampleContainer = selectedTools.includes('Lâmina ou frasco identificado');
      if (actionId === 'materials' && (!selectedTools.includes('Espéculo adequado') || !hasCollectionTool || !hasSampleContainer)) {
        setExamError('Selecione o espéculo, um instrumento de coleta e o recipiente antes de registrar os materiais.');
        return;
      }
      if (actionId === 'speculum' && !selectedTools.includes('Espéculo adequado')) {
        setExamError('Selecione o espéculo adequado antes de registrar esta etapa.');
        return;
      }
      if (actionId === 'collect' && !hasCollectionTool) {
        setExamError('Selecione a espátula ou escova de coleta antes de registrar esta etapa.');
        return;
      }
      if (actionId === 'sample' && !hasSampleContainer) {
        setExamError('Selecione o recipiente identificado antes de registrar esta etapa.');
        return;
      }
    }
    if (status === 'done' && actionId === 'reading' && !note) {
      setExamError('Registre os valores da pressão arterial antes de concluir esta etapa.');
      return;
    }
    if (status === 'done' && station.id === 'pressao' && actionId === 'reading' && !/\d+\s*\/\s*\d+/.test(note ?? '')) {
      setExamError('Use valores de pressão no formato sistólica/diastólica, por exemplo 120/80.');
      return;
    }
    if (isVolvo && status === 'done' && !note) note = `Ação simulada registrada: ${station.actions.find((item) => item.id === actionId)?.label}.`;
    const result = status === 'done' ? getClinicalResult(station, currentVariant, actionId) : undefined;
    const measurementEntered = actionId === 'measure' && Boolean(note);
    if (!notApplicable && status === 'done' && ['viewer', 'measure', 'weigh', 'height', 'orthostatic', 'vitals', 'exam', 'wound', 'inspection', 'auscultation', 'percussion', 'superficial_palpation', 'deep_palpation', 'stability', 'complications'].includes(actionId) && !result && !measurementEntered) {
      setExamError('Não há resultado cadastrado para esta ação/variante. A ação não foi registrada como concluída.');
      return;
    }
    setLogs((current) => [...current.filter((entry) => entry.actionId !== actionId), note === undefined ? { actionId, status } : { actionId, status, note }]);
    setExamError('');
    if (notApplicable || status !== 'done') {
      setClinicalResults((current) => {
        const next = { ...current };
        delete next[actionId];
        return next;
      });
      return;
    }
    if (status === 'done') {
      const studentRecord = note && (!['viewer', 'measure', 'weigh', 'height', 'orthostatic', 'vitals', 'exam', 'wound'].includes(actionId) || measurementEntered) ? { label: station.actions.find((item) => item.id === actionId)?.label ?? actionId, content: note, source: (['measure', 'weigh', 'height', 'orthostatic', 'vitals'].includes(actionId) ? 'medida simulada' : 'registro do estudante') as 'medida simulada' | 'registro do estudante' } : undefined;
      if (result || (studentRecord && !isVolvo)) {
        setClinicalResults((current) => ({ ...current, [actionId]: result ?? studentRecord! }));
        setExamError('');
        if (!isVolvo || actionId !== 'viewer') setPanel('results');
      } else if (['viewer', 'measure', 'weigh', 'height', 'orthostatic', 'vitals', 'exam', 'wound', 'inspection', 'auscultation', 'percussion', 'superficial_palpation', 'deep_palpation', 'stability', 'complications'].includes(actionId)) {
        setExamError(`Não há resultado cadastrado para “${station.actions.find((item) => item.id === actionId)?.label ?? actionId}” nesta variante. A ação não foi registrada como interpretação concluída.`);
      }
    } else {
      setClinicalResults((current) => {
        const next = { ...current };
        delete next[actionId];
        return next;
      });
    }
  }
  function perform(actionId: string) {
    const item = station.actions.find((entry) => entry.id === actionId);
    if (!item || currentVariant?.nonApplicableActions?.includes(actionId)) return;
    const answer = values[actionId] ?? '';
    const expected = currentVariant?.expectedAnswers?.[actionId] ?? (actionId === 'classify' && currentVariant?.expectedClassification ? currentVariant.expectedClassification : item.expected);
    const correct = isOsceAnswerCorrect(station.id, actionId, answer, expected);
    record(actionId, correct ? 'done' : 'wrong', answer);
  }
  function scenarioText() {
    return buildPatientContext(station, currentVariant);
  }
  function evaluatorContext() {
    return buildEvaluatorContext(station, currentVariant);
  }
  function buildVoiceForm(audio: Blob) {
    const form = new FormData();
    form.set('task', 'reply');
    form.set('stationId', station.id);
    form.set('patient', currentPatient);
    form.set('scenario', scenarioText());
    form.set('messages', JSON.stringify(chat.slice(-29)));
    form.set('audio', audio, `recording.${audio.type.includes('mp4') ? 'm4a' : 'webm'}`);
    return form;
  }
  async function synthesizeChunk(text: string) {
    const { data, error } = await supabase.functions.invoke('osce-coach', { body: { task: 'speak', stationId: station.id, patient: currentPatient, text } });
    if (error || !data?.audio) return null;
    return data as SpeechClip;
  }
  async function speak(text: string) {
    const ok = await speakText(text, synthesizeChunk);
    if (!ok) setVoiceError('A resposta ficou disponível em texto, mas o áudio está indisponível.');
  }
  function applyUpdates(updates: { id: string; status: Log['status']; evidence: string }[], studentMessages: ChatLine[]) {
    const allowed = new Set(station.actions.map((item) => item.id));
    const manualOnly = new Set(['speculum', 'collect', 'sample', 'remove_speculum', 'measure', 'reading', 'weigh', 'height', 'calculate']);
    const valid = updates.filter((update) => allowed.has(update.id) && !manualOnly.has(update.id) && !station.actions.find((item) => item.id === update.id)?.options && !currentVariant?.nonApplicableActions?.includes(update.id) && canCompleteOsceAction(station.id, update.id, logs) && ['done', 'partial', 'wrong'].includes(update.status) && studentMessages.some((entry) => entry.role === 'student' && entry.text.includes(update.evidence)) && (update.status !== 'done' || !['viewer', 'measure', 'weigh', 'height', 'orthostatic', 'vitals', 'exam', 'wound'].includes(update.id) || Boolean(getClinicalResult(station, currentVariant, update.id))));
if (!valid.length) return;
const newlyRecorded = valid.filter((update) => !logs.some((entry) => entry.actionId === update.id));
if (newlyRecorded.length) setPanel('results');
    const results = newlyRecorded.flatMap((update) => {
      if (update.status !== 'done') return [];
      const result = getClinicalResult(station, currentVariant, update.id);
      return result ? [[update.id, result] as const] : [];
    });
    if (results.length) {
      setClinicalResults((current) => ({ ...current, ...Object.fromEntries(results) }));
      setPanel('results');
    }
    setLogs((current) => {
      const taken = new Set(current.map((entry) => entry.actionId));
      const added = newlyRecorded.filter((update) => !taken.has(update.id)).map((update) => ({ actionId: update.id, status: update.status, note: `Evidência verbal: ${update.evidence}` }));
      return added.length ? [...current, ...added] : current;
    });
  }
  // Avaliação do checklist roda em segundo plano, sem atrasar a fala do paciente.
  async function evaluateInBackground(conversation: ChatLine[], completedIds: string[]) {
    setEvaluationPending(true);
    try {
      const { data, error } = await supabase.functions.invoke('osce-coach', { body: { task: 'evaluate', stationId: station.id, patient: currentPatient, scenario: evaluatorContext(), actions: station.actions.filter((item) => !currentVariant?.nonApplicableActions?.includes(item.id) && !item.options).map((item) => ({ id: item.id, label: item.label, category: item.category })), completedActionIds: completedIds, messages: conversation.slice(-12) } });
      if (error) throw new Error(await functionErrorMessage(error, 'Não foi possível atualizar o checklist agora.'));
      if (!Array.isArray(data?.actions)) throw new Error(data?.error ?? 'A avaliação retornou um formato inválido.');
      applyUpdates(data.actions, conversation);
      setEvaluationError('');
    } catch (reason) {
      setEvaluationError(reason instanceof Error ? reason.message : 'Não foi possível gerar a avaliação verbal. As ações manuais continuam disponíveis.');
    } finally {
      setEvaluationPending(false);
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
      const { data, error } = await supabase.functions.invoke('osce-coach', { body: { task: 'reply', stationId: station.id, patient: currentPatient, scenario: scenarioText(), messages: isVolvo ? conversation.slice(-30) : conversation } });
      if (error) throw new Error(await functionErrorMessage(error, 'Não foi possível continuar a conversa com IA.'));
      if (typeof data?.reply !== 'string') throw new Error(data?.error ?? 'A IA retornou uma resposta inválida.');
      const reply = isVolvo ? safeVolvoReply(text, activeVariantIndex, data.reply) : data.reply;
      setChat((current) => [...current, { role: 'patient', text: reply }]);
      setAiPending(false);
      if (mode === 'training' && !isVolvo) void evaluateInBackground(conversation, logs.map((item) => item.actionId));
      if (patientAudio) void speak(reply);
    } catch (reason) {
      if (isVolvo) {
        setChat([...conversation, { role: 'patient', text: safeVolvoReply(text, activeVariantIndex) }]);
        return;
      }
      setAiError(reason instanceof Error ? reason.message : 'Não foi possível continuar a conversa com IA.');
      setChat(chat);
      setMessage(text);
    } finally { setAiPending(false); }
  }
  async function sendVoice(audio: Blob) {
    setVoicePending(true); setVoiceError('');
    try {
      const { data, error } = await supabase.functions.invoke('osce-coach', { body: buildVoiceForm(audio) });
      if (error) throw new Error(await functionErrorMessage(error, 'Não foi possível processar o áudio. Tente gravar novamente.'));
      if (typeof data?.transcript !== 'string' || typeof data?.reply !== 'string') throw new Error(data?.error ?? 'A resposta de voz ficou indisponível.');
      const conversation = [...chat, { role: 'student' as const, text: data.transcript }];
      const reply = isVolvo ? safeVolvoReply(data.transcript, activeVariantIndex, data.reply) : data.reply;
      setChat([...conversation, { role: 'patient', text: reply }]);
      setVoicePending(false);
      if (mode === 'training' && !isVolvo) void evaluateInBackground(conversation, logs.map((item) => item.actionId));
      if (patientAudio) void speak(reply);
    } catch (reason) { setVoiceError(reason instanceof Error ? reason.message : 'Não foi possível processar o áudio.'); }
    finally { setVoicePending(false); }
  }
  async function toggleRecording() {
    if (recording) { setRecording(false); recorderRef.current?.stop(); return; }
    if (voicePending || aiPending || finished) return;
    stopSpeech();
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
    setConfirm(null);
    if (finished || finalizing || aiPending || voicePending || recording) return;
    if (evaluationPending) {
      setExamError('A avaliação da conversa ainda está em andamento. Aguarde alguns segundos antes de finalizar.');
      return;
    }
    stopSpeech();
    let finalLogs = logs;
    let finalScore = score;
    if (isVolvo && currentVariant) {
      setFinalizing(true);
      const review = await assessVolvoAttempt(station, currentVariant, logs, values, chat);
      finalLogs = review.logs;
      finalScore = calculateOsceScore(station, currentVariant, finalLogs);
      setLogs(finalLogs);
      setExamError(review.message);
      setFinalizing(false);
    }
    setFinished(true);
    setActive(false);
    const missingResults = station.actions.filter((item) => ['viewer', 'measure', 'weigh', 'height', 'orthostatic', 'vitals', 'exam', 'wound'].includes(item.id) && logs.find((entry) => entry.actionId === item.id)?.status === 'done' && !getClinicalResult(station, currentVariant, item.id) && !(item.id === 'measure' && logs.find((entry) => entry.actionId === item.id)?.note));
    if (missingResults.length) setExamError(`Resultado não cadastrado para: ${missingResults.map((item) => item.label).join(', ')}. Essas ações não foram verificadas por resultado clínico.`);
    if (!user) {
      setSaveMessage('Entre na sua conta para salvar esta tentativa no histórico.');
      return;
    }
    setSaveMessage('Salvando tentativa…');
    const durationSeconds = seconds;
  const actionLog = station.actions.map((item, index) => {
    const entry = finalLogs.find((logged) => logged.actionId === item.id);
    const notApplicable = currentVariant?.nonApplicableActions?.includes(item.id) ?? false;
    if (isVolvo) return { action_id: item.id, label: item.label, category: item.category, weight: item.weight, critical: item.critical ?? false, status: notApplicable ? 'na' : entry?.status ?? 'skipped', note: entry?.note ?? null, clinical_result: clinicalResults[item.id]?.content ?? null };
    return { action_id: item.id, label: mode === 'exam' ? `Etapa ${String(index + 1).padStart(2, '0')}` : item.label, category: mode === 'exam' ? '' : item.category, weight: item.weight, critical: mode === 'exam' ? false : item.critical ?? false, status: notApplicable ? 'na' : mode === 'exam' ? entry ? 'done' : 'skipped' : entry?.status ?? 'skipped', note: mode === 'exam' ? null : entry?.note ?? null, clinical_result: mode === 'exam' ? null : clinicalResults[item.id]?.content ?? getClinicalResult(station, currentVariant, item.id)?.content ?? null };
  });
    const { data, error } = await supabase.from('osce_station_sessions').insert({ user_id: user.id, station_id: `${station.id}:${variant}`, station_title: `${station.title}${currentVariant && mode === 'training' ? ` · ${currentVariant.label}` : ''}`, mode, duration_seconds: durationSeconds, score: finalScore, action_log: actionLog }).select('id, station_title, mode, score, duration_seconds, created_at, action_log').single();
    setSaveMessage(error ? 'Não foi possível salvar esta tentativa no histórico.' : 'Tentativa salva no histórico.');
    if (data) setAttempts((current) => [data as Attempt, ...current].slice(0, 8));
  }
  function leaveStation() {
    stopSpeech();
    if (recording) { recorderRef.current?.stop(); setRecording(false); }
    setConfirm(null); setActive(false); setFinished(false); setLogs([]); setSeconds(0); setChat([]); setValues({}); setSelectedTools([]); setClinicalResults({}); setExamOpened(false); setRadiographRequested(false); setExamError(''); setEvaluationError('');
  }
  function changeStation(id: string) {
    setSelectedId(id); setVariant(-1); setActive(false); setFinished(false); setLogs([]); setSeconds(0); setChat([]); setValues({}); setSelectedTools([]); setClinicalResults({}); setExamOpened(false); setRadiographRequested(false); setExamError(''); setEvaluationError(''); setPanel('checklist');
    void navigate({ to: '/osce', search: { station: id } });
  }

  if (facultyMode) return <FacultyOsce onExit={() => setFacultyMode(false)} onAttempt={(id, score, durationSeconds, actionLog) => {
    if (!user) {
      setSaveMessage('Entre na sua conta para salvar esta tentativa no histórico.');
      return;
    }
    setSaveMessage('Salvando tentativa…');
    const item = stationById(id);
    void supabase.from('osce_station_sessions').insert({ user_id: user.id, station_id: id, station_title: item.title, mode: 'exam', duration_seconds: durationSeconds, score, action_log: actionLog }).select('id, station_title, mode, score, duration_seconds, created_at, action_log').single().then(({ data, error }) => {
      setSaveMessage(error ? 'Não foi possível salvar esta tentativa no histórico.' : 'Tentativa OSCE salva no histórico.');
      if (data) setAttempts((current) => [data as Attempt, ...current].slice(0, 8));
    });
  }} initialStationId={selectedId} saveMessage={saveMessage} />;

  const categories = [...new Set(station.actions.map((item) => item.category))];
  const competencyScores = categories.map((category) => {
    const items = station.actions.filter((item) => item.category === category && !currentVariant?.nonApplicableActions?.includes(item.id) && scoredLogs.find((entry) => entry.actionId === item.id)?.status !== 'na');
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    const earned = items.reduce((sum, item) => { const status = scoredLogs.find((entry) => entry.actionId === item.id)?.status; return sum + item.weight * (status === 'done' ? 1 : status === 'partial' ? 0.5 : 0); }, 0);
    return { category, score: total ? Math.round(earned / total * 100) : null };
  });
  const sequenceIssues = station.id === 'preventivo' && recorded.has('remove_speculum') && !recorded.has('collect') && !currentVariant?.nonApplicableActions?.includes('collect') ? ['O espéculo foi retirado sem registro de coleta. A retirada é posterior à coleta quando indicada; se foi adiada, justifique a decisão.'] : [];

  if (finalizing) return <main className="page osce-page"><p role="status">Estação encerrada. Avaliando as respostas para gerar a devolutiva…</p></main>;

  if (finished) return <OsceResults station={station} mode={mode} variant={currentVariant} logs={logs} score={score} seconds={seconds} competencies={competencyScores} sequenceIssues={sequenceIssues} clinicalResults={clinicalResults} saveMessage={saveMessage} assessmentMessage={examError} onRetry={retryCase} onNewCase={newCaseSameTheme} canSelectNewCase={(station.variants?.length ?? 0) > 1} onBack={leaveStation} />;

  if (!active) return <OscePicker mode={mode} onModeChange={(next) => { setMode(next); setFacultyMode(false); }} onFaculty={() => setFacultyMode(true)} station={station} onSelect={changeStation} variant={variant} onVariantChange={setVariant} onStart={start} attempts={attempts} historyMessage={historyMessage} />;

  const currentScenario = currentVariant?.scenario ?? station.scenario;
  const completeCount = logs.filter((item) => item.status === 'done' && !currentVariant?.nonApplicableActions?.includes(item.actionId)).length;
  const applicableActions = station.actions.filter((item) => !currentVariant?.nonApplicableActions?.includes(item.id));
  const pendingCount = Math.max(0, applicableActions.length - logs.filter((item) => !currentVariant?.nonApplicableActions?.includes(item.actionId)).length);
  const progressPct = applicableActions.length ? Math.round((logs.filter((item) => !currentVariant?.nonApplicableActions?.includes(item.actionId)).length / applicableActions.length) * 100) : 0;
  const hasTools = ['preventivo', 'pressao', 'imc', 'birads', 'volvo'].includes(station.id);
  const busy = aiPending || voicePending;

  const viewerResult = getClinicalResult(station, currentVariant, 'viewer');
  const viewer = station.id === 'birads' && <article className="osce-viewer"><div className="flex items-center gap-2"><Image size={18} /><strong>Laudo mamográfico · representação textual</strong></div><p>Não há mamografia real anexada. O conteúdo abaixo é o laudo textual educacional desta variante.</p><Button size="sm" variant="outline" onClick={() => { const opening = !examOpened; setExamOpened(opening); if (opening && !recorded.has('viewer')) record('viewer', 'done', 'Exame acessado e disponibilizado.'); }}>{examOpened ? 'Fechar exame' : 'Abrir / revisar exame'}</Button>{examOpened && <div className="osce-exam-finding">{viewerResult ? <><strong>Achados:</strong> {viewerResult.content}<p><strong>Data:</strong> {currentVariant?.examDate ?? 'Não informada'}{currentVariant?.comparison ? ` · ${currentVariant.comparison}` : ''}</p>{currentVariant?.limitation && <p><strong>Limitação:</strong> {currentVariant.limitation}</p>}</> : <><strong>Resultado indisponível</strong><p>Esta variante não contém descrição do exame; nenhum achado pode ser inferido.</p></>}</div>}</article>;
  const volvoRadiograph = station.id === 'volvo' && <OsceVolvoRadiology requested={radiographRequested} opened={examOpened} result={viewerResult} onRequest={() => { setRadiographRequested(true); record('tests', 'done', 'Solicitou radiografia abdominal.'); }} onToggle={() => { const opening = !examOpened; setExamOpened(opening); if (opening && !recorded.has('viewer')) record('viewer', 'done', 'Acessou e revisou radiografia abdominal.'); }} />;

  const tools = <div className="osce-tools-stack">
    {viewer}
    {volvoRadiograph}
    {station.id === 'preventivo' && !currentVariant?.nonApplicableActions?.includes('speculum') && <article className="osce-tools"><div className="flex items-center gap-2"><Stethoscope size={18} /><strong>Procedimento preventivo · sequência interativa</strong></div><p className="subtext">Selecione os materiais e registre cada etapa efetivamente realizada. A etapa de remoção só aparece após a coleta.</p><div className="osce-tool-pills">{['Espéculo adequado', 'Espátula de Ayre', 'Escova endocervical', 'Lâmina ou frasco identificado'].map((tool) => <button type="button" className={`osce-tool-button ${selectedTools.includes(tool) ? 'selected' : ''}`} key={tool} onClick={() => setSelectedTools((current) => current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool])}>{selectedTools.includes(tool) ? '✓ ' : '+ '}{tool}</button>)}</div><div className="osce-procedure-actions"><Button variant="outline" disabled={!recorded.has('hands') || !recorded.has('explain') || !recorded.has('materials') || !recorded.has('position') || !selectedTools.includes('Espéculo adequado')} onClick={() => record('speculum', 'done')}>Introduzir e visualizar colo</Button><Button variant="outline" disabled={!recorded.has('speculum') || !selectedTools.some((tool) => tool.startsWith('Espátula') || tool.startsWith('Escova'))} onClick={() => record('collect', 'done')}>Realizar coleta</Button><Button variant="outline" disabled={!recorded.has('collect') || !selectedTools.includes('Lâmina ou frasco identificado')} onClick={() => record('sample', 'done')}>Acondicionar e identificar amostra</Button><Button variant="outline" disabled={!recorded.has('collect')} onClick={() => record('remove_speculum', 'done')}>Retirar espéculo</Button></div><p className="subtext">Espéculo retirado: {recorded.has('remove_speculum') ? 'sim' : 'não'}.</p></article>}
    {station.id === 'pressao' && <article className="osce-tools"><div className="flex items-center gap-2"><HeartPulse size={18} /><strong>Registro da medida</strong></div><div className="osce-measure-inputs"><label>Sistólica (mmHg)<input type="number" min="0" value={values['systolic'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, systolic: event.target.value }))} /></label><label>Diastólica (mmHg)<input type="number" min="0" value={values['diastolic'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, diastolic: event.target.value }))} /></label><Button variant="outline" onClick={() => { if (values['systolic'] && values['diastolic']) record('reading', 'done', `${values['systolic']}/${values['diastolic']} mmHg`); }}>Registrar PA</Button><Button variant="outline" disabled={!recorded.has('measure')} onClick={() => { const content = getClinicalResult(station, currentVariant, 'measure'); if (!content) return; const match = content.content.match(/(\d+)\s*\/\s*(\d+)/); if (!match) return; setValues((prev) => ({ ...prev, systolic: match[1]!, diastolic: match[2]! })); record('reading', 'done', `${match[1]}/${match[2]} mmHg`); }}>Usar resultado da variante</Button></div><p className="subtext">Ao registrar a aferição, os valores simulados da variante ficam disponíveis. A prática digital não reproduz ausculta ou sons de Korotkoff.</p></article>}
    {station.id === 'imc' && <article className="osce-tools"><div className="flex items-center gap-2"><HeartPulse size={18} /><strong>Registro antropométrico</strong></div><div className="osce-measure-inputs"><label>Peso (kg)<input type="number" min="0" step="0.1" value={values['weight'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, weight: event.target.value }))} /></label><label>Altura (m)<input type="number" min="0" step="0.01" value={values['height'] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, height: event.target.value }))} /></label><div className="osce-bmi">{logs.some((item) => item.actionId === 'calculate' && item.status === 'done') ? `IMC ${values['bmi'] ?? '—'}` : 'IMC ainda não calculado'}</div><Button variant="outline" onClick={() => { if (values['weight'] && values['height'] && Number(values['height']) > 0) { record('weigh', 'done', `${values['weight']} kg`); record('height', 'done', `${values['height']} m`); } }}>Registrar medidas</Button><Button variant="outline" disabled={!values['weight'] || !values['height'] || Number(values['height']) <= 0} onClick={() => { const bmi = (Number(values['weight']) / Number(values['height']) ** 2).toFixed(1); setValues((current) => ({ ...current, bmi })); record('calculate', 'done', bmi); }}>Calcular IMC</Button></div><p className="subtext">O valor calculado é mostrado somente após selecionar Calcular IMC; a classificação exige referência adequada à população.</p></article>}
  </div>;

  const checklist = <div className="osce-actions-body">
    <div className="osce-legend" aria-label="Legenda"><span><b>✓</b> Correto</span><span><b>½</b> Parcial</span><span><b>×</b> Incorreto</span><span><b>—</b> Não feito</span><span><b>N/A</b> Não se aplica</span></div>
    {categories.map((category) => <div className="osce-action-group" key={category}>{mode === 'training' && <h3>{category}</h3>}{station.actions.filter((item) => item.category === category && (mode !== 'exam' || !currentVariant?.nonApplicableActions?.includes(item.id))).map((item) => {
      const actionFinding = getClinicalResult(station, currentVariant, item.id);
      const examActions = station.actions.filter((action) => !currentVariant?.nonApplicableActions?.includes(action.id));
      const actionIndex = (mode === 'exam' ? examActions : station.actions).indexOf(item);
      const log = logs.find((entry) => entry.actionId === item.id);
      return <div className={`osce-action-row ${mode === 'exam' ? '' : log ? `status-${log.status}` : ''}`} key={item.id}>
        <div className="osce-action-copy">
          <strong>{mode === 'exam' ? `Etapa ${String(actionIndex + 1).padStart(2, '0')}` : item.label}{mode === 'training' && item.critical && <span className="critical-label"><ShieldAlert size={12} />Crítico</span>}</strong>
          {mode === 'training' && <small>{currentVariant?.nonApplicableActions?.includes(item.id) ? 'Não aplicável a esta variante.' : log ? `${item.tip}${log.note ? ` Evidência: ${log.note}` : ''}` : 'Registre esta etapa após realizá-la.'}</small>}
          {mode === 'training' && log?.status === 'done' && actionFinding && <small className="osce-exam-finding"><strong>Achado após esta ação:</strong> {actionFinding.content}</small>}
          {(item.options || currentVariant?.expectedAnswers?.[item.id]) && (mode === 'exam' || !item.options ? <input aria-label={mode === 'exam' ? `Decisão da etapa ${actionIndex + 1}` : item.label} value={values[item.id] ?? ''} disabled={mode === 'exam' && Boolean(log)} onChange={(event) => setValues((prev) => ({ ...prev, [item.id]: event.target.value }))} placeholder={mode === 'exam' ? 'Registre sua decisão' : 'Registre sua decisão clínica'} /> : <select aria-label={item.label} value={values[item.id] ?? ''} onChange={(event) => setValues((prev) => ({ ...prev, [item.id]: event.target.value }))}><option value="">Selecionar resultado…</option>{item.options?.map((option) => <option key={option}>{option}</option>)}</select>)}
        </div>
        <div className="osce-action-buttons">{currentVariant?.nonApplicableActions?.includes(item.id) ? <span className="subtext">Não aplicável neste caso</span> : item.options || currentVariant?.expectedAnswers?.[item.id] ? <Button size="sm" variant="outline" disabled={!values[item.id] || (mode === 'exam' && Boolean(log)) || (item.id === 'classify' && !examOpened)} onClick={() => perform(item.id)}>{mode === 'exam' ? 'Registrar decisão' : 'Registrar escolha'}</Button> : mode === 'exam' ? <Button size="sm" variant="outline" disabled={Boolean(log) || (item.id === 'viewer' && !examOpened)} onClick={() => record(item.id, 'done', values[item.id])}>Registrar etapa</Button> : statusOrder.map((status) => <button key={status} type="button" disabled={status === 'done' && (item.id === 'viewer' || item.id === 'explain') && (item.id !== 'viewer' || !examOpened)} className={log?.status === status ? 'active' : ''} aria-pressed={log?.status === status} aria-label={`${statusLabels[status]}: ${item.label}`} title={statusLabels[status]} onClick={() => record(item.id, status, values[item.id])}>{status === 'done' ? <Check size={14} /> : status === 'partial' ? '½' : status === 'wrong' ? '×' : status === 'na' ? 'N/A' : '—'}</button>)}</div>
      </div>;
    })}</div>)}
  </div>;

  return <main className="page osce-page osce-live">
    <header className="osce-live-head">
      <div className="min-w-0">
        <button className="osce-back" onClick={() => setConfirm('exit')}><ArrowLeft size={15} /> Sair da estação</button>
        <h1>{mode === 'exam' ? 'Estação OSCE' : station.title}</h1>
        <p className="subtext">{mode === 'exam' ? 'Modo prova' : `${station.category} · Modo treinamento`}</p>
      </div>
      <div className="osce-live-meta">
        <div className="osce-timer" title="Tempo decorrido"><Clock3 size={16} />{formatClock(seconds)}</div>
        <Button onClick={() => setConfirm('finish')} disabled={busy || recording || evaluationPending}><Check />Finalizar estação</Button>
      </div>
    </header>

    <details className="osce-brief" open>
      <summary><span className="tag">INSTRUÇÕES DA ESTAÇÃO</span><span className="osce-brief-text">{station.door}</span><ChevronDown size={16} /></summary>
      <div className="osce-scenario">{mode === 'exam' ? isVolvo ? `Homem de ${currentAge} anos procura atendimento por distensão abdominal. Investigue o caso; os achados são apresentados conforme você executa as ações.` : 'Investigue o caso por meio de entrevista, exame e ações disponíveis. Os achados são apresentados conforme você os solicita.' : currentScenario}</div>
    </details>

    <div className="osce-workspace">
      <OsceChat patient={mode === 'exam' ? 'Paciente simulado' : currentPatient} {...(mode === 'exam' ? {} : { age: currentAge })} lines={chat} message={message} onMessageChange={setMessage} onSend={() => void talk()} busy={busy} recording={recording} onToggleRecording={() => void toggleRecording()} finished={finished} error={aiError} voiceError={voiceError} patientAudio={patientAudio} onPatientAudioChange={setPatientAudio} showPrompts />

      <aside className="osce-side">
        <div className="osce-progress-card">
          <div className="flex items-baseline justify-between"><strong>Progresso</strong><span className="osce-progress-count">{mode === 'exam' ? `${logs.filter((item) => !currentVariant?.nonApplicableActions?.includes(item.actionId)).length} registradas` : `${logs.filter((item) => !currentVariant?.nonApplicableActions?.includes(item.actionId)).length}/${applicableActions.length} etapas aplicáveis`}</span></div>
          {mode === 'training' && <Progress value={progressPct} className="h-2 mt-3" />}
          <small>{isVolvo || mode === 'exam' ? 'Feedback aparece só ao finalizar.' : `${completeCount} corretas · ${pendingCount} pendentes. Dicas aparecem ao registrar cada etapa.`}{evaluationPending ? ' Avaliando conversa…' : ''}</small>
        </div>
        {examError && <div role="alert" className="osce-chat-alert">{examError}</div>}
        {evaluationError && <div role="alert" className="osce-chat-alert">{evaluationError}</div>}
        <Tabs value={panel} onValueChange={setPanel} className="osce-tabs">
          <TabsList className="osce-tabs-list">
            <TabsTrigger value="checklist">{isVolvo ? 'Ações e respostas' : 'Checklist'}</TabsTrigger>
            {hasTools && <TabsTrigger value="tools">Materiais e exames</TabsTrigger>}
            <TabsTrigger value="results">Achados ({Object.keys(clinicalResults).length})</TabsTrigger>
          </TabsList>
          <TabsContent value="checklist">{isVolvo ? <OsceVolvoActions station={station} variant={currentVariant} logs={logs} values={values} onChange={(id, value) => setValues((prev) => ({ ...prev, [id]: value }))} onPerform={(id) => record(id, 'done')} onExams={() => setPanel('tools')} /> : checklist}</TabsContent>
          {hasTools && <TabsContent value="tools">{tools}</TabsContent>}
          <TabsContent value="results"><div className="osce-actions-body">{Object.entries(clinicalResults).map(([id, result]) => <article className="osce-exam-finding" key={id}><strong>{result.label}</strong><p>{result.content}</p><small>{result.source}</small></article>)}{chat.filter((line) => line.role === 'patient').map((line, index) => <article className="osce-exam-finding" key={`patient-${index}`}><strong>Informação revelada na conversa</strong><p>{line.text}</p><small>Relato do paciente simulado</small></article>)}{!Object.keys(clinicalResults).length && !chat.some((line) => line.role === 'patient') && <p className="subtext">Os achados aparecerão aqui quando você executar uma ação que disponibilize um resultado clínico.</p>}{(isVolvo || (!Object.keys(clinicalResults).length && !chat.some((line) => line.role === 'patient') && station.id === 'birads')) && <Button variant="outline" onClick={() => setPanel('tools')}>{isVolvo ? 'Consultar painel da radiografia' : 'Abrir exames disponíveis'}</Button>}</div></TabsContent>
        </Tabs>
        <p className="osce-note-line"><span>ⓘ</span>{isVolvo || mode === 'exam' ? 'Diagnóstico, critérios de correção e conduta esperada só são exibidos após finalizar.' : `Checklist com critérios educacionais iniciais (${currentVariant?.validation ?? 'provisional'}); revise referências clínicas atuais.`}</p>
      </aside>
    </div>

    <AlertDialog open={confirm !== null} onOpenChange={(open) => { if (!open) setConfirm(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirm === 'exit' ? 'Sair sem finalizar?' : 'Finalizar estação?'}</AlertDialogTitle>
          <AlertDialogDescription>{confirm === 'exit' ? 'Seu progresso nesta estação será descartado e não será salvo no histórico.' : isVolvo ? 'As ações executadas, a conversa e as respostas preenchidas serão avaliadas. Você não poderá editar a tentativa após finalizar.' : pendingCount > 0 ? `Ainda há ${pendingCount} ${pendingCount === 1 ? 'etapa sem registro' : 'etapas sem registro'}. Elas serão contadas como não realizadas.` : 'Todas as etapas foram registradas. Vamos calcular seu resultado.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Continuar na estação</AlertDialogCancel>
          <AlertDialogAction onClick={() => confirm === 'exit' ? leaveStation() : void finish()}>{confirm === 'exit' ? 'Sair e descartar' : 'Finalizar e ver resultado'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </main>;
}
