import { useState } from 'react';
import { ArrowLeft, Check, Clock3, RotateCcw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { OsceMode, OsceStation, OsceVariant } from '@/lib/osce';
import { volvoCriterion, volvoReferences } from '@/lib/osce-volvo-checklist';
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
  const isVolvo = station.id === 'volvo';
  const recordOnly = mode === 'exam' && !isVolvo;
  const tone = recordOnly ? 'mid' : score >= 80 ? 'good' : score >= 50 ? 'mid' : 'low';
  const headline = recordOnly ? 'Tentativa finalizada' : score >= 80 ? 'Ótima execução!' : score >= 50 ? 'Bom caminho, falta consolidar' : 'Vale repetir esta estação';
  const advice = recordOnly ? 'Este percentual representa somente as etapas registradas; não avalia precisão clínica nem comprova habilidade.' : score >= 80 ? 'Revise as etapas marcadas como parciais, incorretas ou não realizadas.' : 'Revise as etapas críticas e repita a estação para fixar a sequência.';
  const filters = recordOnly ? ['Todos', 'Registradas', 'Não registradas', 'Não aplicáveis'] : ['Todos', 'Acertos', 'Parciais', 'Incorretos', 'Não realizados', 'Não aplicáveis'];
  const rows = station.actions.map((item) => ({ item, log: logs.find((entry) => entry.actionId === item.id) }));
  const visibleRows = rows.filter(({ item, log }) => {
    const na = variant?.nonApplicableActions?.includes(item.id) ?? false;
    if (recordOnly && na) return filter === 'Todos' || filter === 'Não aplicáveis';
    const status = recordOnly ? log ? 'done' : 'skipped' : na ? 'na' : log?.status ?? 'skipped';
    return filter === 'Todos' || (recordOnly && filter === 'Registradas' && Boolean(log)) || (recordOnly && filter === 'Não registradas' && !log) || (!recordOnly && filter === 'Acertos' && status === 'done') || (!recordOnly && filter === 'Parciais' && status === 'partial') || (!recordOnly && filter === 'Incorretos' && status === 'wrong') || (!recordOnly && filter === 'Não realizados' && status === 'skipped') || (filter === 'Não aplicáveis' && status === 'na');
  });

  function explanation(item: (typeof station.actions)[number], log: Log | undefined) {
    const notApplicable = variant?.nonApplicableActions?.includes(item.id) ?? false;
    const status = notApplicable ? 'na' : log?.status ?? 'skipped';
    const criterion = isVolvo ? volvoCriterion(item, variant, variant ? station.variants?.indexOf(variant) ?? 0 : 0) : undefined;
    const expected = recordOnly ? undefined : variant?.expectedAnswers?.[item.id] ?? (item.id === 'classify' ? variant?.expectedClassification : item.expected);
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
    return { status, expected, observed, reason: criterion?.reason ?? reason, improvement: isVolvo && !expected ? criterion?.expected ?? improvement : improvement, finding, criterion };
  }

  const hasResolution = !recordOnly && Boolean(variant?.resolution || variant?.finding || variant?.examResult || variant?.physicalFindings || variant?.management);

  return (
    <main className="page osce-page">
      <button className="osce-back" onClick={onBack}><ArrowLeft size={15} /> Voltar às estações</button>
      <section className={`osce-result-hero ${tone}`}>
        <div className="osce-score-ring" style={{ ['--pct' as string]: `${score}%` }}><strong>{score}%</strong><span>{recordOnly ? 'registro' : 'pontuação'}</span></div>
        <div>
          <span className="tag">RESULTADO · {mode === 'exam' ? 'MODO PROVA' : 'TREINAMENTO'}</span>
          <h1>{headline}</h1>
          <p>{recordOnly ? 'Estação OSCE' : `${station.title} · ${station.category}${variant ? ` · ${variant.label}` : ''}`}</p>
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
          <h2>{recordOnly ? 'Registro por competência' : 'Desempenho por competência'}</h2>
          {recordOnly && <p className="subtext mb-3">Percentual de etapas registradas, sem avaliação de acerto.</p>}
          <div className="osce-competencies">{competencies.map((item) => {
            const applicable = station.actions.filter((action) => action.category === item.category && !variant?.nonApplicableActions?.includes(action.id));
            const registered = applicable.filter((action) => logs.some((entry) => entry.actionId === action.id)).length;
            const recordedPct = applicable.length ? Math.round(registered / applicable.length * 100) : 0;
            return <div key={item.category}><div className="flex justify-between text-xs"><strong>{item.category}</strong><span>{item.score === null ? 'Sem itens aplicáveis' : recordOnly ? `${recordedPct}% registradas` : `${item.score}%`}</span></div>{recordOnly ? <Progress value={recordedPct} className="h-2 mt-2" /> : <Progress value={item.score ?? 0} className="h-2 mt-2" />}</div>;
          })}</div>
          {Object.keys(clinicalResults).length > 0 && <details className="osce-resolution mt-4" open><summary>Achados consultados durante a tentativa</summary><div>{Object.entries(clinicalResults).map(([id, result]) => <article className="osce-exam-finding" key={id}><strong>{result.label}</strong><p>{result.content}</p><small>{result.source}</small></article>)}</div></details>}
          {sequenceIssues.map((issue) => <div className="critical-label mt-3" key={issue}><ShieldAlert size={12} />{issue}</div>)}
          {hasResolution && <details className="osce-resolution mt-4" open><summary>Resolução comentada do caso</summary><div>
            <p><strong>Resumo:</strong> {variant?.scenario ?? station.scenario}</p>
            {!isVolvo && variant?.patientContext && <p><strong>Contexto relevante:</strong> {variant.patientContext}</p>}
            {(variant?.finding || variant?.examResult) && <p><strong>Achados:</strong> {variant.finding ?? variant.examResult}</p>}
            {variant?.physicalFindings && Object.entries(variant.physicalFindings).map(([key, value]) => <p key={key}><strong>{station.actions.find((action) => action.id === key)?.label ?? key}:</strong> {value}</p>)}
            {(variant?.expectedInterpretation || variant?.expectedClassification) && <p><strong>Interpretação:</strong> {variant.expectedInterpretation ?? variant.expectedClassification}</p>}
            {station.id === 'volvo' && <><p><strong>Diagnóstico sindrômico esperado:</strong> abdome agudo obstrutivo.</p><p><strong>Diagnóstico etiológico esperado:</strong> volvo de sigmoide.</p></>}
            {variant?.management && <p><strong>{isVolvo ? 'Conduta educacional baseada nas referências:' : 'Conduta esperada para estudo (provisória):'}</strong> {variant.management}</p>}
            {variant?.resolution && <p><strong>Justificativa e sequência:</strong> {variant.resolution}</p>}
            {variant?.nonApplicableActions?.length ? <p><strong>Não exigido nesta variante:</strong> {variant.nonApplicableActions.map((id) => station.actions.find((action) => action.id === id)?.label ?? id).join(', ')}.</p> : null}
            <p><strong>Limitações:</strong> {variant?.limitation ?? 'Caso textual educacional provisório; não equivale a exame real.'} {isVolvo ? ' As referências apoiam a conduta; a estação e o checklist ainda não foram validados pela faculdade. A correção de fala e textos livres é automatizada e não certifica destreza.' : ' Conteúdo sujeito a validação clínica documental e revisão por profissional habilitado.'}</p>
            {isVolvo ? <><p><strong>Referências consultadas:</strong></p><ul className="list-disc pl-5">{volvoReferences.map(({ label, url }) => <li key={url}><a className="underline" href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></> : <p><strong>Referências:</strong> Nenhuma referência clínica específica foi verificada para esta resolução.</p>}
          </div></details>}
        </section>

        <section className="osce-panel">
          <h2>{recordOnly ? 'Registro da tentativa' : 'Revisão detalhada por competência'}</h2>
          <div className="osce-review-filters" role="group" aria-label="Filtrar feedback">{filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>
          <div className="osce-review">
            {visibleRows.map(({ item, log }) => {
              const detail = explanation(item, log);
              const status = recordOnly ? variant?.nonApplicableActions?.includes(item.id) ? 'na' : log ? 'done' : 'skipped' : detail.status;
              return <details className={`osce-review-row status-${status}`} key={item.id}>
                <summary><span className="osce-review-mark">{status === 'done' ? <Check size={14} /> : status === 'partial' ? '½' : status === 'na' ? 'N/A' : '!'}</span><span><strong>{recordOnly ? `Etapa ${String(station.actions.filter((action) => !variant?.nonApplicableActions?.includes(action.id)).indexOf(item) + 1).padStart(2, '0')}` : item.label}</strong><small>{recordOnly ? log ? 'Registrada' : status === 'na' ? 'Não aplicável' : 'Não registrada' : `${statusLabels[status]}${detail.expected ? ` · Resposta esperada: ${detail.expected}` : ''}`}</small></span></summary>
                <div className="osce-review-detail">
                  {!recordOnly && <p><strong>O que era esperado:</strong> {detail.criterion?.expected ?? detail.expected ?? item.tip}</p>}
                  <p><strong>O que você fez:</strong> {recordOnly ? log ? 'Etapa registrada durante a tentativa.' : status === 'na' ? 'Não aplicável nesta variante.' : 'Nenhum registro foi feito para esta etapa. Isso não comprova incapacidade fora da simulação.' : detail.observed}</p>
                  {status === 'wrong' && log?.note && <p><strong>Sua resposta registrada:</strong> {log.note}</p>}
                  {!recordOnly && detail.finding && <p><strong>Achado desta variante:</strong> {detail.finding}</p>}
                  {!recordOnly && <p><strong>O que faltou:</strong> {status === 'done' ? 'Nenhuma omissão foi registrada nesta ação.' : status === 'na' ? 'Nada; esta ação não era aplicável.' : status === 'skipped' ? log?.note && isVolvo ? 'O texto foi preservado, mas não houve reconhecimento automático de um acerto. Compare com o critério acima.' : 'A ação não teve evidência registrada nesta tentativa.' : detail.criterion?.expected ?? item.tip}</p>}
                  <p><strong>{recordOnly ? 'Autoavaliação:' : 'Por que importa:'}</strong> {recordOnly ? 'Reflita sobre a evidência e a sequência realizadas; esta tela não divulga os critérios específicos da estação.' : detail.reason}</p>
                  {!recordOnly && <p><strong>Como fazer corretamente:</strong> {detail.improvement}</p>}
                  {!recordOnly && !isVolvo && <p><strong>Exemplo:</strong> {item.id === 'explain' ? 'Explique o achado em linguagem simples, confirme a compreensão da pessoa e combine os próximos passos.' : item.id === 'next' ? variant?.management ?? item.tip : 'Demonstre a ação conforme a sequência e os critérios descritos; ações manuais não podem ser avaliadas integralmente por esta simulação.'}</p>}
                  {!recordOnly && !isVolvo && <p><strong>Referência:</strong> Não há referência específica verificada para este item. Conteúdo provisório sujeito a revisão clínica.</p>}
                  {!recordOnly && item.critical && <p><strong>Limitação de segurança:</strong> A simulação registra a ação declarada, mas não avalia destreza manual real.</p>}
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
