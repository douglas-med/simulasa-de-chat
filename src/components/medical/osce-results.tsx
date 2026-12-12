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
  clinicalResults: Record<string, { label: string; content: string; source: string }>;
  saveMessage: string;
  assessmentMessage: string;
  onRetry: () => void;
  onNewCase: () => void;
  canSelectNewCase: boolean;
  onBack: () => void;
};

export function OsceResults({ station, mode, variant, logs, score, seconds, competencies, sequenceIssues, clinicalResults, saveMessage, assessmentMessage, onRetry, onNewCase, canSelectNewCase, onBack }: Props) {
  const [filter, setFilter] = useState('Todos');
  const tone = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'low';
  const headline = score >= 80 ? 'Ótima execução!' : score >= 50 ? 'Bom caminho, falta consolidar' : 'Vale repetir esta estação';
  const advice = score >= 80 ? 'Revise as etapas marcadas como parciais, incorretas ou não realizadas.' : 'Revise as etapas críticas e repita a estação para fixar a sequência.';
  const filters = ['Todos', 'Acertos', 'Parciais', 'Incorretos', 'Não realizados', 'Não aplicáveis'];
  const rows = station.actions.map((item) => ({ item, log: logs.find((entry) => entry.actionId === item.id) }));
  const visibleRows = rows.filter(({ item, log }) => {
    const status = variant?.nonApplicableActions?.includes(item.id) ? 'na' : log?.status ?? 'skipped';
    return filter === 'Todos' || (filter === 'Acertos' && status === 'done') || (filter === 'Parciais' && status === 'partial') || (filter === 'Incorretos' && status === 'wrong') || (filter === 'Não realizados' && status === 'skipped') || (filter === 'Não aplicáveis' && status === 'na');
  });

  function explanation(item: (typeof station.actions)[number], log: Log | undefined) {
    const notApplicable = variant?.nonApplicableActions?.includes(item.id) ?? false;
    const status = notApplicable ? 'na' : log?.status ?? 'skipped';
    const expected = mode === 'exam' ? undefined : variant?.expectedAnswers?.[item.id] ?? (item.id === 'classify' ? variant?.expectedClassification : item.expected);
    const finding = variant?.physicalFindings?.[item.id] ?? ((item.id === 'viewer' && (variant?.examResult || variant?.finding)) ? variant.examResult ?? variant.finding : undefined);
    const observed = log?.note
      ? `Registro real da tentativa: “${log.note}”.`
      : status === 'skipped'
        ? 'Não há evidência registrada desta ação nesta simulação. Isso não permite concluir que você não saiba realizá-la fora do aplicativo.'
        : status === 'na'
          ? 'Esta ação não se aplicava a esta variante e não deve ser penalizada.'
          : 'Não foi armazenada evidência suficiente para descrever como a ação foi executada.';
    const reason = finding
      ? `Achado pertinente desta variante: ${finding}${variant?.expectedInterpretation ? ` Interpretação do caso: ${variant.expectedInterpretation}` : ''}`
      : `${item.tip}${variant?.scenario ? ` Contexto: ${variant.scenario}` : ''}`;
    const improvement = item.id === 'explain' && variant?.management
      ? `Explique em linguagem simples e informe os próximos passos deste caso: ${variant.management}`
      : item.id === 'next' && variant?.management
        ? variant.management
        : item.tip;
    return { status, expected, observed, reason, improvement, finding };
  }

  const hasResolution = mode === 'training' && Boolean(variant?.resolution || variant?.finding || variant?.examResult || variant?.physicalFindings || variant?.management);

  return (
    <main className="page osce-page">
      <button className="osce-back" onClick={onBack}><ArrowLeft size={15} /> Voltar às estações</button>
      <section className={`osce-result-hero ${tone}`}>
        <div className="osce-score-ring" style={{ ['--pct' as string]: `${score}%` }}><strong>{score}%</strong><span>pontuação</span></div>
        <div>
          <span className="tag">RESULTADO · {mode === 'exam' ? 'MODO PROVA' : 'TREINAMENTO'}</span>
          <h1>{headline}</h1>
          <p>{mode === 'exam' ? 'Estação OSCE' : `${station.title} · ${station.category}${variant ? ` · ${variant.label}` : ''}`}</p>
          <p className="osce-result-meta"><Clock3 size={14} />{formatClock(seconds)} de atendimento{saveMessage ? <> · {saveMessage === 'Tentativa salva no histórico.' ? <Check size={14} /> : null}{saveMessage}</> : null}</p>
          {assessmentMessage && <p role="alert" className="osce-chat-alert">{assessmentMessage}</p>}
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
          {Object.keys(clinicalResults).length > 0 && <details className="osce-resolution mt-4"><summary>Achados consultados durante a tentativa</summary><div>{Object.entries(clinicalResults).map(([id, result]) => <article className="osce-exam-finding" key={id}><strong>{result.label}</strong><p>{result.content}</p><small>{result.source}</small></article>)}</div></details>}
          {sequenceIssues.map((issue) => <div className="critical-label mt-3" key={issue}><ShieldAlert size={12} />{issue}</div>)}
          {hasResolution && <details className="osce-resolution mt-4" open><summary>Resolução comentada do caso</summary><div>
            <p><strong>Resumo:</strong> {variant?.scenario ?? station.scenario}</p>
            {variant?.patientContext && <p><strong>Contexto relevante:</strong> {variant.patientContext}</p>}
            {mode === 'training' && (variant?.finding || variant?.examResult) && <p><strong>Achados:</strong> {variant.finding ?? variant.examResult}</p>}
            {mode === 'training' && variant?.physicalFindings && Object.entries(variant.physicalFindings).map(([key, value]) => <p key={key}><strong>{station.actions.find((action) => action.id === key)?.label ?? key}:</strong> {value}</p>)}
            {mode === 'training' && (variant?.expectedInterpretation || variant?.expectedClassification) && <p><strong>Interpretação:</strong> {variant.expectedInterpretation ?? variant.expectedClassification}</p>}
            {mode === 'training' && variant?.management && <p><strong>Conduta esperada para estudo:</strong> {variant.management}</p>}
            {mode === 'training' && variant?.resolution && <p><strong>Justificativa e sequência:</strong> {variant.resolution}</p>}
            {variant?.nonApplicableActions?.length ? <p><strong>Não exigido nesta variante:</strong> {variant.nonApplicableActions.map((id) => station.actions.find((action) => action.id === id)?.label ?? id).join(', ')}.</p> : null}
            <p><strong>Limitações:</strong> {variant?.limitation ?? 'Caso textual educacional provisório; não equivale a exame real.'} Conteúdo sujeito a validação clínica documental e revisão por profissional habilitado.</p>
            <p><strong>Referências:</strong> Nenhuma referência clínica específica foi verificada para esta resolução.</p>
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
                <summary><span className="osce-review-mark">{status === 'done' ? <Check size={14} /> : status === 'partial' ? '½' : status === 'na' ? 'N/A' : '!'}</span><span><strong>{mode === 'exam' ? `Etapa ${String(station.actions.indexOf(item) + 1).padStart(2, '0')}` : item.label}</strong><small>{statusLabels[status]}{mode === 'training' && detail.expected ? ` · Resposta esperada: ${detail.expected}` : ''}</small></span></summary>
                <div className="osce-review-detail">
                  <p><strong>O que era esperado:</strong> {mode === 'exam' ? 'Consulte os critérios de aprendizagem em treinamento; a prova não apresenta o gabarito detalhado.' : detail.expected ?? item.tip}</p>
                  <p><strong>O que você fez:</strong> {detail.observed}</p>
                  {status === 'wrong' && log?.note && <p><strong>Sua resposta registrada:</strong> {log.note}</p>}
                  {mode === 'training' && detail.finding && <p><strong>Achado desta variante:</strong> {detail.finding}</p>}
                  <p><strong>O que faltou:</strong> {status === 'done' ? 'Nenhuma omissão foi registrada nesta ação.' : status === 'na' ? 'Nada; esta ação não era aplicável.' : status === 'skipped' ? 'A ação não foi registrada durante a tentativa.' : item.tip}</p>
                  <p><strong>Por que importa:</strong> {mode === 'exam' ? 'Reflita sobre a evidência e a sequência realizadas; o modo prova não apresenta a resolução específica antes da autoavaliação em treinamento.' : detail.reason}</p>
                  {mode === 'training' && <p><strong>Como fazer corretamente:</strong> {detail.improvement}</p>}
                  {mode === 'training' && <p><strong>Exemplo:</strong> {item.id === 'explain' ? 'Explique o achado em linguagem simples, confirme a compreensão da pessoa e combine os próximos passos.' : item.id === 'next' ? variant?.management ?? item.tip : 'Demonstre a ação conforme a sequência e os critérios descritos; ações manuais não podem ser avaliadas integralmente por esta simulação.'}</p>}
                  {mode === 'training' && <p><strong>Referência:</strong> Não há referência específica verificada para este item. Conteúdo provisório sujeito a revisão clínica.</p>}
                  {mode === 'training' && item.critical && <p><strong>Limitação de segurança:</strong> A simulação registra a ação declarada, mas não avalia destreza manual real.</p>}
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
