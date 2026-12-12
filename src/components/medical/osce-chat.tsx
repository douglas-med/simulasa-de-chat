import { useEffect, useRef } from 'react';
import { MessageCircle, Mic, MicOff, SendHorizontal, Stethoscope, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type ChatLine = { role: 'patient' | 'student'; text: string };

type Props = {
  patient: string;
  age?: number;
  lines: ChatLine[];
  message: string;
  onMessageChange: (value: string) => void;
  onSend: () => void;
  busy: boolean;
  recording: boolean;
  onToggleRecording: () => void;
  finished: boolean;
  error: string;
  voiceError: string;
  patientAudio: boolean;
  onPatientAudioChange: (value: boolean) => void;
  showPrompts: boolean;
};

const prompts = [
  { label: 'Apresentar-se', text: 'Olá! Sou estudante de Medicina e vou atender você hoje. Qual é o seu nome?' },
  { label: 'Motivo da consulta', text: 'O que traz você aqui hoje?' },
  { label: 'Alergias e medicamentos', text: 'Você tem alguma alergia ou usa algum medicamento?' },
  { label: 'Pedir consentimento', text: 'Vou explicar o que vamos fazer e preciso do seu consentimento. Tudo bem?' },
];

export function OsceChat(props: Props) {
  const { patient, age, lines, message, busy, recording, finished } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const locked = busy || finished || recording;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [lines, busy]);

  function fillPrompt(text: string) {
    props.onMessageChange(text);
    input.current?.focus();
  }

  return (
    <section className="osce-chat-card" aria-label={`Conversa com ${patient}`}>
      <header className="osce-chat-head">
        <span className="osce-chat-avatar">{patient.charAt(0)}</span>
        <div className="min-w-0">
          <strong>{patient}</strong>
          <small>
            <i className={`osce-presence ${busy ? 'busy' : ''}`} />
            {busy ? 'Respondendo…' : age === undefined ? 'Paciente simulado' : `${age} anos · Paciente simulado`}
          </small>
        </div>
        <button
          type="button"
          className={`osce-sound ${props.patientAudio ? 'on' : ''}`}
          aria-pressed={props.patientAudio}
          title={props.patientAudio ? 'Desligar voz do paciente' : 'Ligar voz do paciente'}
          onClick={() => props.onPatientAudioChange(!props.patientAudio)}
        >
          {props.patientAudio ? <Volume2 size={16} /> : <VolumeX size={16} />}
          <span>{props.patientAudio ? 'Voz ligada' : 'Voz desligada'}</span>
        </button>
      </header>

      <div className="osce-chat-scroll" ref={scroller} aria-live="polite">
        {lines.length === 0 ? (
          <div className="osce-chat-empty">
            <span className="osce-chat-empty-icon"><MessageCircle size={28} /></span>
            <h3>Comece a consulta com {patient}</h3>
            <p>Escreva ou grave sua fala como se estivesse diante do paciente. A IA responde em personagem e registra o que você verbalizar com clareza.</p>
            {props.showPrompts && (
              <div className="osce-prompt-list" role="group" aria-label="Sugestões para começar">
                {prompts.map((item) => (
                  <button type="button" key={item.label} className="osce-prompt" onClick={() => fillPrompt(item.text)}>{item.label}</button>
                ))}
              </div>
            )}
          </div>
        ) : (
          lines.map((line, index) => (
            <div className={`osce-msg ${line.role}`} key={`${index}-${line.text.slice(0, 12)}`}>
              <span className="osce-msg-avatar">{line.role === 'student' ? <Stethoscope size={15} /> : patient.charAt(0)}</span>
              <div>
                <small>{line.role === 'student' ? 'Você' : patient}</small>
                <p>{line.text}</p>
              </div>
            </div>
          ))
        )}
        {busy && (
          <div className="osce-msg patient">
            <span className="osce-msg-avatar">{patient.charAt(0)}</span>
            <div><small>{patient}</small><p className="osce-typing" aria-label="Paciente está respondendo"><i /><i /><i /></p></div>
          </div>
        )}
        {props.error && <p role="alert" className="osce-chat-alert">{props.error} A mensagem não foi processada. Tente novamente.</p>}
        {props.voiceError && <p role="alert" className="osce-chat-alert">{props.voiceError}</p>}
      </div>

      <div className="osce-compose">
        {lines.length > 0 && props.showPrompts && !finished && (
          <div className="osce-prompt-list compact" role="group" aria-label="Sugestões rápidas">
            {prompts.map((item) => (
              <button type="button" key={item.label} className="osce-prompt" disabled={locked} onClick={() => fillPrompt(item.text)}>{item.label}</button>
            ))}
          </div>
        )}
        {recording && <div className="osce-recording" role="status"><i />Gravando… toque no microfone para enviar sua fala.</div>}
        <form
          className="osce-compose-row"
          onSubmit={(event) => { event.preventDefault(); props.onSend(); }}
        >
          <textarea
            ref={input}
            rows={2}
            aria-label="Converse com o paciente"
            value={message}
            disabled={locked}
            placeholder={finished ? 'Estação finalizada' : 'Escreva o que você diria ao paciente…  (Enter envia, Shift+Enter quebra linha)'}
            onChange={(event) => props.onMessageChange(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); props.onSend(); } }}
          />
          <Button
            type="button"
            size="icon"
            className="osce-mic"
            variant={recording ? 'destructive' : 'outline'}
            title={recording ? 'Parar e enviar gravação' : 'Falar com o paciente'}
            aria-label={recording ? 'Parar e enviar gravação' : 'Falar com o paciente'}
            disabled={(busy && !recording) || finished}
            onClick={props.onToggleRecording}
          >
            {recording ? <MicOff size={18} /> : <Mic size={18} />}
          </Button>
          <Button type="submit" size="icon" className="osce-send" title="Enviar mensagem" aria-label="Enviar mensagem" disabled={!message.trim() || locked}>
            <SendHorizontal size={18} />
          </Button>
        </form>
      </div>
    </section>
  );
}
