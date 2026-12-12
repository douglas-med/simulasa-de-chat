import { useState } from 'react';
import { Check, Clock3 } from 'lucide-react';
import { formatClock, statusLabels, type Attempt } from './osce-types';

export function OsceHistory({ attempts, mode, message }: { attempts: Attempt[]; mode: 'training' | 'exam'; message: string }) {
  const [selected, setSelected] = useState<Attempt | null>(null);
  const visibleAttempts = attempts.filter((attempt) => !mode || attempt.mode === 'training' || mode !== 'exam');
  return <>
    {message && <p role="alert" className="osce-chat-alert mt-4">{message}</p>}
    {visibleAttempts.length > 0 && <section className="osce-history mt-7">
      <div className="section-heading"><div><h2>Tentativas recentes</h2><p className="subtext">Seu histórico individual de prática OSCE.</p></div><Clock3 size={18} className="text-primary" /></div>
      <div className="osce-history-list">{visibleAttempts.map((attempt) => <button type="button" className="osce-history-row text-left" key={attempt.id} onClick={() => setSelected(attempt)}>
        <strong>{mode === 'exam' ? 'Tentativa de prova OSCE' : attempt.station_title}</strong>
        <span>{attempt.mode === 'exam' ? 'Prova' : 'Treinamento'}</span>
        <span className={`osce-score-pill ${attempt.score >= 80 ? 'good' : attempt.score >= 50 ? 'mid' : 'low'}`}>{attempt.score}%</span>
        <small>{new Date(attempt.created_at).toLocaleDateString('pt-BR')} · {formatClock(attempt.duration_seconds)}</small>
      </button>)}</div>
    </section>}
    {selected && <div className="osce-history-modal" role="dialog" aria-modal="true" aria-labelledby="osce-history-title">
      <section className="osce-panel">
        <button className="osce-back" onClick={() => setSelected(null)}>Voltar ao histórico</button>
        <h2 id="osce-history-title">{mode === 'exam' ? 'Tentativa OSCE' : selected.station_title}</h2>
        <p>{selected.mode === 'exam' ? 'Modo prova' : 'Treinamento'} · {selected.score}% · {formatClock(selected.duration_seconds)}</p>
        <div className="osce-review">{(selected.action_log ?? []).map((entry) => <details className={`osce-review-row status-${entry.status}`} key={entry.action_id}>
          <summary><span className="osce-review-mark">{entry.status === 'done' ? <Check size={14} /> : statusLabels[entry.status]}</span><span><strong>{mode === 'exam' ? 'Etapa registrada' : entry.label}</strong><small>{statusLabels[entry.status]}</small></span></summary>
          <div className="osce-review-detail">{entry.note && <p><strong>Registro:</strong> {entry.note}</p>}{entry.clinical_result && <p><strong>Achado salvo:</strong> {entry.clinical_result}</p>}</div>
        </details>)}</div>
      </section>
    </div>}
  </>;
}
