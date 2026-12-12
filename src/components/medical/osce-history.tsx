import { useState } from 'react';
import { Check, Clock3 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { formatClock, statusLabels, type Attempt } from './osce-types';

export function OsceHistory({ attempts, mode, message }: { attempts: Attempt[]; mode: 'training' | 'exam'; message: string }) {
  const [selected, setSelected] = useState<Attempt | null>(null);
  const visibleAttempts = attempts.filter((attempt) => mode !== 'exam' || attempt.mode === 'training');
  const restricted = mode === 'exam';
  return <>
    {message && <p role="alert" className="osce-chat-alert mt-4">{message}</p>}
    {visibleAttempts.length > 0 && <section className="osce-history mt-7">
      <div className="section-heading"><div><h2>Tentativas recentes</h2><p className="subtext">Seu histórico individual de prática OSCE.</p></div><Clock3 size={18} className="text-primary" /></div>
      <div className="osce-history-list">{visibleAttempts.map((attempt) => <button type="button" className="osce-history-row text-left" key={attempt.id} onClick={() => setSelected(attempt)}>
        <strong>{mode === 'exam' ? 'Treinamento anterior' : attempt.mode === 'exam' ? 'Tentativa de prova OSCE' : attempt.station_title}</strong>
        <span>{attempt.mode === 'exam' ? 'Prova' : 'Treinamento'}</span>
        <span className={`osce-score-pill ${attempt.score >= 80 ? 'good' : attempt.score >= 50 ? 'mid' : 'low'}`}>{attempt.score}%</span>
        <small>{new Date(attempt.created_at).toLocaleDateString('pt-BR')} · {formatClock(attempt.duration_seconds)}</small>
      </button>)}</div>
    </section>}
    <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        {selected && <>
          <DialogTitle>{restricted ? 'Tentativa anterior' : selected.mode === 'exam' ? 'Tentativa OSCE' : selected.station_title}</DialogTitle>
          <p>{restricted ? 'Detalhes ocultos durante o modo prova.' : selected.mode === 'exam' ? 'Modo prova' : 'Treinamento'} · {selected.score}% · {formatClock(selected.duration_seconds)}</p>
          {restricted ? <p className="subtext">O histórico detalhado fica disponível no modo treinamento, após concluir a prova atual.</p> : <div className="osce-review">{(selected.action_log ?? []).map((entry, index) => {
            const notApplicable = entry.status === 'na';
            const unrecorded = entry.status === 'skipped' || notApplicable;
            return <details className={`osce-review-row ${selected.mode === 'exam' ? '' : `status-${entry.status}`}`} key={entry.action_id}>
              <summary><span className="osce-review-mark">{selected.mode === 'exam' ? notApplicable ? 'N/A' : unrecorded ? '—' : <Check size={14} /> : entry.status === 'done' ? <Check size={14} /> : statusLabels[entry.status]}</span><span><strong>{selected.mode === 'exam' ? `Etapa ${String(index + 1).padStart(2, '0')}` : entry.label}</strong><small>{selected.mode === 'exam' ? notApplicable ? 'Não aplicável' : unrecorded ? 'Não registrada' : 'Registrada' : statusLabels[entry.status]}</small></span></summary>
              <div className="osce-review-detail">{selected.mode !== 'exam' && entry.note && <p><strong>Registro:</strong> {entry.note}</p>}{selected.mode !== 'exam' && entry.clinical_result && <p><strong>Achado salvo:</strong> {entry.clinical_result}</p>}</div>
            </details>;
          })}{!selected.action_log?.length && <p className="subtext">Esta tentativa não contém detalhes de ações ou achados salvos.</p>}</div>}
        </>}
      </DialogContent>
    </Dialog>
  </>;
}
