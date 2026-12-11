import { ArrowLeft, Check, Clock3, RotateCcw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { OsceMode, OsceStation } from '@/lib/osce';
import { formatClock, statusLabels, type Competency, type Log } from './osce-types';

type Props = {
  station: OsceStation;
  mode: OsceMode;
  variantLabel?: string | undefined;
  logs: Log[];
  score: number;
  seconds: number;
  competencies: Competency[];
  sequenceIssues: string[];
  saveMessage: string;
  onRetry: () => void;
  onBack: () => void;
};

export function OsceResults({ station, mode, variantLabel, logs, score, seconds, competencies, sequenceIssues, saveMessage, onRetry, onBack }: Props) {
  const tone = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'low';
  const headline = score >= 80 ? 'Ótima execução!' : score >= 50 ? 'Bom caminho, falta consolidar' : 'Vale repetir esta estação';
  const advice = score >= 80 ? 'Revise apenas as etapas marcadas como parciais, incorretas ou não realizadas.' : 'Revise as etapas críticas e repita a estação para fixar a sequência.';
  const birads5 = station.id === 'birads' && logs.find((entry) => entry.actionId === 'classify')?.note === 'BI-RADS 5';

  return (
    <main className="page osce-page">
      <button className="osce-back" onClick={onBack}><ArrowLeft size={15} /> Voltar às estações</button>
      <section className={`osce-result-hero ${tone}`}>
        <div className="osce-score-ring" style={{ ['--pct' as string]: `${score}%` }}><strong>{score}%</strong><span>pontuação</span></div>
        <div>
          <span className="tag">RESULTADO · {mode === 'exam' ? 'MODO PROVA' : 'TREINAMENTO'}</span>
          <h1>{headline}</h1>
          <p>{mode === 'exam' ? station.title : `${station.title} · ${station.category}`}{variantLabel ? ` · ${variantLabel}` : ''}</p>
          <p className="osce-result-meta"><Clock3 size={14} />{formatClock(seconds)} de atendimento{saveMessage ? <> · <Check size={14} />{saveMessage}</> : null}</p>
          <p>{advice}</p>
          <div className="osce-result-actions">
            <Button onClick={onRetry}><RotateCcw />Tentar novamente</Button>
            <Button variant="outline" onClick={onBack}>Escolher outra estação</Button>
          </div>
        </div>
      </section>

      <div className="osce-result-grid">
        <section className="osce-panel">
          <h2>Desempenho por competência</h2>
          <div className="osce-competencies">
            {competencies.map((item) => (
              <div key={item.category}>
                <div className="flex justify-between text-xs"><strong>{item.category}</strong><span>{item.score === null ? 'Sem itens aplicáveis' : `${item.score}%`}</span></div>
                <Progress value={item.score ?? 0} className="h-2 mt-2" />
              </div>
            ))}
          </div>
          {sequenceIssues.map((issue) => <div className="critical-label mt-3" key={issue}><ShieldAlert size={12} />{issue}</div>)}
          {birads5 && <p className="subtext">Classificação registrada: BI-RADS 5. Explique que indica elevada suspeita e que não confirma malignidade sem confirmação diagnóstica.</p>}
        </section>

        <section className="osce-panel">
          <h2>Revisão etapa por etapa</h2>
          <div className="osce-review">
            {station.actions.map((item) => {
              const log = logs.find((entry) => entry.actionId === item.id);
              const status = log?.status ?? 'skipped';
              return (
                <div className={`osce-review-row status-${status}`} key={item.id}>
                  <span className="osce-review-mark">{status === 'done' ? <Check size={14} /> : status === 'partial' ? '½' : status === 'na' ? 'N/A' : '!'}</span>
                  <div>
                    <strong>{item.label}</strong>
                    <small>{statusLabels[status]}{log?.note ? ` · ${log.note}` : ''}</small>
                    {status !== 'done' && status !== 'na' && <small className="osce-review-tip">{item.critical ? 'Erro relevante / crítico · ' : ''}{item.tip}</small>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
