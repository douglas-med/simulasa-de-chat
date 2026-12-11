import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Stethoscope, UserRound, Check, RotateCcw, Clock3, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { environments, getEnvironment, type EnvironmentId } from '@/lib/simulation';
import { useSessions } from '@/components/medical/session-context';
import { supabase } from '@/integrations/supabase/client';
import { functionErrorMessage } from '@/lib/functionError';

const caseIds: Record<EnvironmentId, string> = {
  ubs: 'ubs-cefaleia-01',
  osc: 'osc-sono-01',
  emergencia: 'emergencia-dor-toracica-01',
};
type ChatMessage = { id: number; role: 'patient' | 'user'; text: string };
type Assessment = { overall_score: number; competency_scores: Record<string, number>; feedback: string };
const patientGenders: Record<EnvironmentId, 'female' | 'male'> = { ubs: 'female', osc: 'male', emergencia: 'male' };

export const Route=createFileRoute('/simulacao')({validateSearch:(search:Record<string,unknown>):{ambiente?:EnvironmentId}=>{const value=search['ambiente']; return value==='ubs'||value==='osc'||value==='emergencia'?{ambiente:value}:{};},head:()=>({meta:[{title:'Simulação de atendimento | Clínica Virtual'},{name:'description',content:'Converse com pacientes fictícios e pratique o atendimento em UBS, OSC ou Emergência.'},{property:'og:title',content:'Simulação de atendimento | Clínica Virtual'},{property:'og:description',content:'Prática clínica em formato de conversa com pacientes fictícios.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Simulation});
function Simulation(){const {ambiente}=Route.useSearch();const env=getEnvironment(ambiente??'ubs');return <Chat key={env.id} environment={env.id}/>}
function Chat({environment}:{environment:EnvironmentId}){
 const env=getEnvironment(environment);const navigate=useNavigate();const {addSession,refreshSessions}=useSessions();
 const [messages,setMessages]=useState<ChatMessage[]>([{id:0,role:'patient',text:env.opening}]);const [draft,setDraft]=useState('');const [finished,setFinished]=useState(false);const [pending,setPending]=useState(false);const [recording,setRecording]=useState(false);const [error,setError]=useState('');const [assessment,setAssessment]=useState<Assessment|null>(null);const [seconds,setSeconds]=useState(0);const messagesRef=useRef<HTMLDivElement>(null);const recorderRef=useRef<MediaRecorder|null>(null);const streamRef=useRef<MediaStream|null>(null);
 useEffect(()=>{if(finished)return;const timer=setInterval(()=>setSeconds(value=>value+1),1000);return()=>clearInterval(timer)},[finished]);
 useEffect(()=>{messagesRef.current?.scrollTo({top:messagesRef.current.scrollHeight,behavior:'smooth'})},[messages,pending,error,assessment]);
 useEffect(()=>()=>{streamRef.current?.getTracks().forEach(track=>track.stop())},[]);
 async function callAI(action:'reply',conversation:ChatMessage[]):Promise<{reply:string;audio?:string;audioContentType?:string}>;
 async function callAI(action:'assess',conversation:ChatMessage[]):Promise<Assessment>;
 async function callAI(action:'reply'|'assess',conversation:ChatMessage[]):Promise<{reply:string;audio?:string;audioContentType?:string}|Assessment>{
  const {data,error:invokeError}=await supabase.functions.invoke('simulate-patient',{body:{action,environmentId:environment,caseId:caseIds[environment],patientGender:patientGenders[environment],durationSeconds:seconds,messages:conversation.slice(-30).map(message=>({role:message.role==='user'?'user':'assistant',content:message.text}))}});
  if(invokeError)throw new Error(await functionErrorMessage(invokeError,'A IA não conseguiu responder agora. Tente novamente.'));
  if(action==='reply'&&typeof data?.reply==='string')return data as {reply:string;audio?:string;audioContentType?:string};
  if(action==='assess'&&data?.assessment?.competency_scores)return data.assessment as Assessment;
  throw new Error('A IA não retornou uma resposta válida. Tente novamente.');
 }
 async function playAudio(audio?:string,contentType?:string){
  if(!audio)return;
  const binary=atob(audio);const bytes=new Uint8Array(binary.length);for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
  const url=URL.createObjectURL(new Blob([bytes],{type:contentType??'audio/mpeg'}));const player=new Audio(url);
  player.onended=()=>URL.revokeObjectURL(url);player.onerror=()=>URL.revokeObjectURL(url);
  try{await player.play()}catch{URL.revokeObjectURL(url)}
 }
 async function send(text=draft){
  const content=text.trim();if(!content||finished||pending)return;
  const nextMessages=[...messages,{id:Date.now(),role:'user' as const,text:content}];
  setMessages(nextMessages);setDraft('');setPending(true);setError('');
  try{const result=await callAI('reply',nextMessages);setMessages(previous=>[...previous,{id:Date.now()+1,role:'patient',text:result.reply}]);await playAudio(result.audio,result.audioContentType);if(!result.audio)setError('A resposta foi exibida em texto, mas o áudio está indisponível.');}
  catch(reason){setError(reason instanceof Error?reason.message:'Não foi possível receber resposta da IA.');}
  finally{setPending(false);}
 }
 async function startRecording(){
  if(recording||pending||finished)return;
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){setError('Este navegador não oferece gravação de áudio. Escreva sua mensagem.');return;}
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});streamRef.current=stream;
   const recorder=new MediaRecorder(stream);recorderRef.current=recorder;const chunks:BlobPart[]=[];
   recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
   recorder.onstop=()=>{stream.getTracks().forEach(track=>track.stop());streamRef.current=null;const audio=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});void sendVoice(audio)};
   recorder.start();setRecording(true);setError('');
  }catch{setError('Não foi possível acessar o microfone. Verifique a permissão do navegador.');}
 }
 function stopRecording(){if(!recording)return;setRecording(false);recorderRef.current?.stop()}
 async function sendVoice(audio:Blob){
  setPending(true);setError('');
  try{
   const form=new FormData();form.set('audio',audio,`recording.${audio.type.includes('mp4')?'m4a':'webm'}`);form.set('environmentId',environment);form.set('caseId',caseIds[environment]);form.set('patientGender',patientGenders[environment]);form.set('messages',JSON.stringify(messages.slice(-29).map(message=>({role:message.role==='user'?'user':'assistant',content:message.text}))));
   const {data,error:invokeError}=await supabase.functions.invoke('patient-voice',{body:form});
   if(invokeError)throw new Error(await functionErrorMessage(invokeError,'Não foi possível processar o áudio. Tente gravar novamente.'));
   if(typeof data?.transcript!=='string'||typeof data?.reply!=='string')throw new Error(data?.error??'A resposta de voz ficou indisponível.');
   setMessages(previous=>[...previous,{id:Date.now(),role:'user',text:data.transcript},{id:Date.now()+1,role:'patient',text:data.reply}]);await playAudio(data.audio,data.audioContentType);
  }catch(reason){setError(reason instanceof Error?reason.message:'Não foi possível processar o áudio.');}
  finally{setPending(false);}
 }
 async function finish(){
  if(finished||pending)return;
  setPending(true);setError('');
  try{
   const result=await callAI('assess',messages);
   setAssessment(result);setFinished(true);
   addSession({id:`session-${Date.now()}`,name:env.complaint,environment:env.name,date:new Date().toLocaleDateString('pt-BR'),duration:`${Math.max(1,Math.ceil(seconds/60))} min`,score:result.overall_score,competencies:result.competency_scores,feedback:result.feedback});
   await refreshSessions();
  }catch(reason){setError(reason instanceof Error?reason.message:'Não foi possível avaliar e salvar o atendimento.');}
  finally{setPending(false);}
 }
 return <main className="page"><div className="page-heading"><div><h1>Um novo encontro, um novo aprendizado.</h1><p className="subtext">Atendimento simulado · {env.fullName}</p></div><Button variant="outline" disabled={finished||pending} onClick={()=>void finish()}><Check/>Finalizar atendimento</Button></div><div className="flex flex-wrap gap-2 mb-6">{environments.map(item=><Button key={item.id} variant={item.id===environment?'default':'outline'} onClick={()=>navigate({to:'/simulacao',search:{ambiente:item.id}})}>{item.name}</Button>)}</div><div className="chat-layout"><section className="chat-panel"><div className="chat-header"><div className="flex gap-3 items-center"><div className="avatar"><UserRound size={18}/></div><div><strong className="text-sm">{env.patient}</strong><div className="text-[10px] text-muted-foreground mt-1">Paciente fictício · {env.name}</div></div></div><span className="flex gap-2 items-center text-xs text-muted-foreground"><Clock3 size={14}/>{Math.floor(seconds/60).toString().padStart(2,'0')}:{(seconds%60).toString().padStart(2,'0')}</span></div><div className="chat-messages" ref={messagesRef} aria-live="polite">{messages.map(message=><div className={`chat-message ${message.role==='user'?'user':''}`} key={message.id}><div className="avatar">{message.role==='user'?<Stethoscope size={16}/>:<UserRound size={16}/>}</div><div><div className="message-name">{message.role==='user'?'Você':env.patient}</div><div className="chat-bubble">{message.text}</div></div></div>)}{pending&&<div className="text-xs text-muted-foreground">{finished?'Preparando seu feedback…':recording?'Gravando sua fala…':`${env.patient} está respondendo…`}</div>}{error&&<div role="alert" className="text-sm text-destructive">{error}</div>}{finished&&<div className="text-center rounded-lg bg-accent p-5"><Check className="mx-auto mb-2 text-primary"/><strong>Atendimento finalizado · {assessment?.overall_score}%</strong><p className="subtext">{assessment?.feedback}</p><Button variant="link" onClick={()=>navigate({to:'/historico'})}>Ver histórico</Button></div>}</div><div className="chat-compose">{!finished&&<div className="quick-prompts">{['Há quanto tempo começou?','Quais sintomas você sente?','Usa algum medicamento?'].map(prompt=><Button key={prompt} variant="outline" size="sm" disabled={pending||recording} onClick={()=>void send(prompt)}>{prompt}</Button>)}</div>}<form className="chat-input-row" onSubmit={event=>{event.preventDefault();void send()}}><textarea aria-label="Mensagem ao paciente" placeholder={finished?'Atendimento finalizado':'Converse com o paciente…'} value={draft} disabled={finished||pending||recording} rows={2} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();void send()}}}/><Button size="icon" type="button" variant={recording?'destructive':'outline'} title={recording?'Parar gravação':'Falar com o paciente'} aria-label={recording?'Parar gravação':'Falar com o paciente'} disabled={pending||finished} onClick={()=>recording?stopRecording():void startRecording()}>{recording?<MicOff/>:<Mic/>}</Button><Button size="icon" type="submit" title="Enviar mensagem" aria-label="Enviar mensagem" disabled={!draft.trim()||pending||finished||recording}><Send/></Button></form><div className="mt-3 text-[10px] text-muted-foreground flex items-center gap-1.5"><ShieldCheck size={12}/>Caso fictício · Respostas em texto e voz · IA para simulação educacional, sem substituir atendimento médico</div></div></section><aside className="patient-panel"><span className="tag">FICHA DO PACIENTE</span><h2 className="mt-4 mb-1">{env.patient}</h2><p className="subtext">{env.age} anos · {env.name}</p><div className="patient-details"><div className="patient-detail"><span>QUEIXA PRINCIPAL</span>{env.complaint}</div><div className="patient-detail"><span>AMBIENTE</span>{env.fullName}</div><div className="patient-detail"><span>FOCO DA PRÁTICA</span>{environment==='emergencia'?'Avaliação inicial e priorização':'Anamnese e escuta ativa'}</div></div>{assessment&&<div className="patient-detail mt-5"><span>SEU DESEMPENHO</span><strong>{assessment.overall_score}%</strong>{Object.entries(assessment.competency_scores).map(([skill,score])=><div key={skill} className="flex justify-between text-xs"><span>{skill}</span><strong>{score}%</strong></div>)}</div>}<p className="subtext clinical-note mt-5">Este atendimento é uma simulação educacional e não substitui orientação médica real.</p><Button variant="outline" className="w-full mt-5" disabled={pending||recording} onClick={()=>{setMessages([{id:0,role:'patient',text:env.opening}]);setFinished(false);setPending(false);setSeconds(0);setDraft('');setError('');setAssessment(null)}}><RotateCcw/>Reiniciar caso</Button></aside></div></main>
}
