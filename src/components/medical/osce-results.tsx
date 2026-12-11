import { useState } from 'react';
import { ArrowLeft, Check, Clock3, RotateCcw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { OsceMode, OsceStation, OsceVariant } from '@/lib/osce';
import { formatClock, statusLabels, type Competency, type Log } from './osce-types';

type Props = {
  station: OsceStation;
  mode: OsceMode;
  variant?: OsceVariant | undefined;
  logs: Log[];
  score: number;
  seconds: number;
  competencies: Competency[];
  sequenceIssues: string[];
  saveMessage: string;
  onRetry: () => void;
  onNewCase: () => void;
  canSelectNewCase: boolean;
  onBack: () => void;
};

export function OsceResults({ station, mode, variant, logs, score, seconds, competencies, sequenceIssues, saveMessage, onRetry, onNewCase, canSelectNewCase, onBack }: Props) {
  const [filter, setFilter] = useState('Todos');
  const tone = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'low';
  const headline = score >= 80 ? 'Ótima execução!' : score >= 50 ? 'Bom caminho, falta consolidar' : 'Vale repetir esta estação';
  const advice = score >= 80 ? 'Revise as etapas marcadas como parciais, incorretas ou não realizadas.' : 'Revise as etapas críticas e repita a estação para fixar a sequência.';
  const filters = ['Todos', 'Acertos', 'Parciais', 'Incorretos', 'Não realizados'];
  const expectedClassification = variant?.expectedClassification;
  const rows = station.actions.map((item) => ({ item, log: logs.find((entry) => entry.actionId === item.id) }));
  const visibleRows = rows.filter(({ log }) => filter === 'Todos' || (filter === 'Acertos' && log?.status === 'done') || (filter === 'Parciais' && log?.status === 'partial') || (filter === 'Incorretos' && log?.status === 'wrong') || (filter === 'Não realizados' && (!log || log.status === 'skipped')));

  function explanation(item: (typeof station.actions)[number], log: Log | undefined) {
    const status = log?.status ?? 'skipped';
    const expected = item.id === 'classify' ? expectedClassification : item.expected;
    const finding = variant?.finding ?? variant?.examResult ?? variant?.physicalFindings?.[item.id];
    const observed = log?.note ? `Evidência registrada nesta tentativa: “${log.note}”.` : status === 'skipped' ? 'Não há evidência registrada de execução nesta tentativa; isso não permite afirmar que a habilidade esteja ausente fora da simulação.' : 'Não foi armazenada evidência específica suficiente para descrever a execução.';
    const reason = finding ? `Neste caso, os achados relevantes eram: ${finding}${variant?.expectedInterpretation ? ` Interpretação esperada: ${variant.expectedInterpretation}` : ''}` : `${item.tip}${variant?.scenario ? ` Contexto desta variante: ${variant.scenario}` : ''}`;
    const improvement = item.id === 'explain' && variant?.management ? `Explique em linguagem simples e informe os próximos passos deste caso: ${variant.management}` : item.id === 'next' && variant?.management ? variant.management : item.tip;
    return { status, expected, observed, reason, improvement, finding };
  }

  const hasResolution = Boolean(variant?.resolution || variant?.finding || variant?.examResult || variant?.physicalFindings || variant?.management);

  return (
    <main className="page osce-page">
      <button className="osce-back" onClick={onBack}><ArrowLeft size={15} /> Voltar às estações</button>
      <section className={`osce-result-hero ${tone}`}>
        <div className="osce-score-ring" style={{ ['--pct' as string]: `${score}%` }}><strong>{score}%</strong><span>pontuação</span></div>
        <div>
          <span className="tag">RESULTADO · {mode === 'exam' ? 'MODO PROVA' : 'TREINAMENTO'}</span>
          <h1>{headline}</h1>
          <p>{station.title} · {station.category}{variant ? ` · ${variant.label}` : ''}</p>
          <p className="osce-result-meta"><Clock3 size={14} />{formatClock(seconds)} de atendimento{saveMessage ? <> · <Check size={14} />{saveMessage}</> : null}</p>
          <p>{advice}</p>
          <div className="osce-result-actions">
            <Button onClick={onRetry}><RotateCcw />Repetir este caso</Button>
            {station.variants && <Button variant="outline" disabled={!canSelectNewCase} onClick={onNewCase}>{canSelectNewCase ? 'Novo caso do mesmo tema' : 'Ainda não há outro caso para este tema'}</Button>}
            <Button variant="outline" onClick={onBack}>Escolher outra estação</Button>
          </div>
        </div>
      </section>

      <div className="osce-result-grid">
        <section className="osce-panel">
          <h2>Desempenho por competência</h2>
          <div className="osce-competencies">{competencies.map((item) => <div key={item.category}><div className="flex justify-between text-xs"><strong>{item.category}</strong><span>{item.score === null ? 'Sem itens aplicáveis' : `${item.score}%`}</span></div><Progress value={item.score ?? 0} className="h-2 mt-2" /></div>)}</div>
          {sequenceIssues.map((issue) => <div className="critical-label mt-3" key={issue}><ShieldAlert size={12} />{issue}</div>)}
          {hasResolution && <details className="osce-resolution mt-4"><summary>Resolução comentada do caso</summary><div>
            <p><strong>Resumo:</strong> {variant?.scenario ?? station.scenario}</p>
            {variant?.patientContext && <p><strong>Contexto relevante:</strong> {variant.patientContext}</p>}
            {(variant?.finding || variant?.examResult) && <p><strong>Achados disponibilizados:</strong> {variant.finding ?? variant.examResult}</p>}
            {variant?.physicalFindings && Object.entries(variant.physicalFindings).map(([key, value]) => <p key={key}><strong>{station.actions.find((action) => action.id === key)?.label ?? key}:</strong> {value}</p>)}
            <p><strong>Interpretação:</strong> {variant?.expectedInterpretation ?? variant?.expectedClassification ?? 'Executar e documentar as competências solicitadas conforme a tarefa desta estação.'}</p>
            {variant?.management && <p><strong>Conduta:</strong> {variant.management}</p>}
            {variant?.resolution && <p><strong>Sequência/justificativa:</strong> {variant.resolution}</p>}
            <p><strong>Limitação e validação:</strong> {variant?.limitation ?? 'Caso textual educacional provisório; não equivale a imagem, diretriz verificada ou revisão profissional.'} {variant?.validation === 'provisional' ? 'Pendente de validação clínica documental.' : ''}</p>
          </div></details>}
        </section>

        <section className="osce-panel">
          <h2>Revisão detalhada por competência</h2>
          <div className="osce-review-filters" role="group" aria-label="Filtrar feedback">{filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>
          <div className="osce-review">
            {visibleRows.map(({ item, log }) => {
              const detail = explanation(item, log);
              const status = detail.status;
              return <details className={`osce-review-row status-${status}`} key={item.id}>
                <summary><span className="osce-review-mark">{status === 'done' ? <Check size={14} /> : status === 'partial' ? '½' : status === 'na' ? 'N/A' : '!'}</span><span><strong>{item.label}</strong><small>{statusLabels[status]}{detail.expected && item.id === 'classify' ? ` · Gabarito do caso: ${detail.expected}` : ''}</small></span></summary>
                <div className="osce-review-detail">
                  <p><strong>O que era esperado:</strong> {detail.expected ?? item.tip}</p>
                  <p><strong>O que foi registrado:</strong> {detail.observed}</p>
                  {detail.finding && <p><strong>Achado específico desta variante:</strong> {detail.finding}</p>}
                  <p><strong>Por que importa neste caso:</strong> {detail.reason}</p>
                  {(status !== 'done' || item.id === 'explain' || item.id === 'next') && <p><strong>Como melhorar:</strong> {detail.improvement}</p>}
                  {item.critical && <p><strong>Segurança:</strong> Etapa identificada como relevante para segurança educacional; a simulação não avalia destreza manual.</p>}
                </div>
              </details>;
            })}
            {!visibleRows.length && <p className="subtext">Nenhum item nesta categoria.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
