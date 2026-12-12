import { useMemo, useState } from 'react';
import { Activity, ArrowRight, Check, ClipboardCheck, HeartPulse, Scissors, Stethoscope, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { osceStations, type OsceMode, type OsceStation } from '@/lib/osce';
import { OsceHistory } from './osce-history';
import type { Attempt } from './osce-types';

const categoryIcons = { Ginecologia: HeartPulse, Cirurgia: Scissors, 'Atenção Primária': Users, 'Habilidades clínicas': Activity } as const;

type Props = {
  mode: OsceMode;
  onModeChange: (mode: OsceMode) => void;
  onFaculty: () => void;
  station: OsceStation;
  onSelect: (id: string) => void;
  variant: number;
  onVariantChange: (value: number) => void;
  onStart: () => void;
  attempts: Attempt[];
  historyMessage: string;
};

export function OscePicker({ mode, onModeChange, onFaculty, station, onSelect, variant, onVariantChange, onStart, attempts, historyMessage }: Props) {
  const [filter, setFilter] = useState<string>('Todas');
  const categories = useMemo(() => ['Todas', ...new Set(osceStations.map((item) => item.category))], []);
  const visible = osceStations.filter((item) => filter === 'Todas' || item.category === filter);
  const exam = mode === 'exam';
  const visibleAttempts = attempts.filter((attempt) => !exam || attempt.mode !== 'exam');
  const average = visibleAttempts.length ? Math.round(visibleAttempts.reduce((sum, item) => sum + item.score, 0) / visibleAttempts.length) : null;

  return (
    <main className="page osce-page">
      <section className="osce-hero">
        <div>
          <span className="tag">TREINAMENTO PRÁTICO</span>
          <h1>Estações OSCE</h1>
          <p>Converse com pacientes simulados, execute as etapas clínicas e receba feedback por competência. Siga os 3 passos abaixo para começar.</p>
        </div>
        <div className="osce-hero-stats">
          <div><strong>{visibleAttempts.length}</strong><span>tentativas recentes</span></div>
          <div><strong>{average === null ? '—' : `${average}%`}</strong><span>média de acertos</span></div>
        </div>
      </section>

      <div className="osce-step-title"><span>1</span><div><h2>Como você quer praticar?</h2><p>Escolha o formato da estação.</p></div></div>
      <section className="osce-mode-row" aria-label="Modo de prática">
        <button type="button" aria-pressed={mode === 'training'} onClick={() => onModeChange('training')} className={`osce-mode ${mode === 'training' ? 'selected' : ''}`}>
          <span className="osce-mode-icon"><HeartPulse /></span>
          <span><strong>Treinamento</strong><small>Dicas após cada etapa e sem pressão de tempo. Ideal para aprender.</small></span>
          {mode === 'training' && <Check className="osce-mode-check" size={18} />}
        </button>
        <button type="button" aria-pressed={exam} onClick={() => onModeChange('exam')} className={`osce-mode ${exam ? 'selected' : ''}`}>
          <span className="osce-mode-icon"><ClipboardCheck /></span>
          <span><strong>Modo prova</strong><small>Checklist e diagnóstico ocultos até o fim, com cronômetro.</small></span>
          {exam && <Check className="osce-mode-check" size={18} />}
        </button>
        <button type="button" onClick={onFaculty} className="osce-mode osce-mode-faculty">
          <span className="osce-mode-icon"><Clock3 /></span>
          <span><strong>OSCE fiel · 10º período</strong><small>Rodízio de 6 estações: 1 min de leitura, 5 min de execução e 1 min de devolutiva.</small></span>
          <ArrowRight className="osce-mode-check" size={18} />
        </button>
      </section>

      <div className="osce-step-title"><span>2</span><div><h2>Escolha uma estação</h2><p>{exam ? 'No modo prova os casos ficam reservados até você iniciar.' : 'Conteúdos educacionais baseados em pistas compartilhadas; não confirmam a próxima prova.'}</p></div></div>
      <div className="osce-filters" role="group" aria-label="Filtrar por área">
        {categories.map((category) => <button type="button" key={category} aria-pressed={filter === category} className={`osce-chip ${filter === category ? 'active' : ''}`} onClick={() => setFilter(category)}>{category}</button>)}
      </div>
      <div className="osce-station-grid">
        {visible.map((item) => {
          const Icon = categoryIcons[item.category] ?? Stethoscope;
          const index = osceStations.indexOf(item);
          const selected = station.id === item.id;
          return (
            <button type="button" aria-pressed={selected} className={`osce-station-card ${selected ? 'selected' : ''}`} key={item.id} onClick={() => onSelect(item.id)}>
              <span className="osce-station-top"><span className="osce-station-icon"><Icon size={18} /></span>{selected ? <span className="osce-selected-badge"><Check size={12} />Selecionada</span> : <span className="tag">{item.category}</span>}</span>
              <strong>{exam ? `Estação ${String(index + 1).padStart(2, '0')}` : item.title}</strong>
              <span className="osce-station-meta">{exam ? 'Caso clínico reservado' : `${item.actions.length} ações avaliáveis · ${item.variants?.length ?? 1} casos`}</span>
            </button>
          );
        })}
      </div>

      <div className="osce-step-title"><span>3</span><div><h2>Pronto para começar?</h2><p>Revise a estação e inicie quando quiser.</p></div></div>
      <section className="osce-startbar">
        <div className="osce-startbar-copy">
          <span className="tag">{exam ? 'Estação OSCE' : station.category}</span>
          <h3>{exam ? 'Estação selecionada' : station.title}</h3>
          <p>{exam ? 'Leia as instruções da porta e conduza o atendimento. Diagnóstico e critérios ficam reservados até a finalização.' : station.door}</p>
        </div>
        {station.variants && !exam && (
          <label className="osce-variant">Caso direcionado
            <select value={variant} onChange={(event) => onVariantChange(Number(event.target.value))}>
              <option value={-1}>Sortear variante</option>
              {station.variants.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}
            </select>
          </label>
        )}
        {station.variants && exam && <p className="subtext">Uma variante será sorteada ao iniciar, sem revelar o diagnóstico.</p>}
        <Button size="lg" className="osce-start-button" onClick={onStart}><ClipboardCheck />Iniciar {exam ? 'prova' : 'treinamento'}<ArrowRight /></Button>
      </section>

      <p className="clinical-note mt-5">A simulação digital registra decisões e sequência, mas não certifica habilidade manual. Critérios educacionais iniciais dependem de revisão docente e validação clínica; versões vigentes e protocolos locais não foram verificados pelo aplicativo.</p>

      {historyMessage && <p role="alert" className="osce-chat-alert mt-4">{historyMessage}</p>}
      {visibleAttempts.length > 0 && (
        <section className="osce-history mt-7">
          <div className="section-heading"><div><h2>Tentativas recentes</h2><p className="subtext">Seu histórico individual de prática OSCE.</p></div><Trophy size={18} className="text-primary" /></div>
          <div className="osce-history-list">
            {visibleAttempts.map((attempt) => (
              <div className="osce-history-row" key={attempt.id}>
                <strong>{attempt.station_title}</strong>
                <span>{attempt.mode === 'exam' ? 'Prova' : 'Treinamento'}</span>
                <span className={`osce-score-pill ${attempt.score >= 80 ? 'good' : attempt.score >= 50 ? 'mid' : 'low'}`}>{attempt.score}%</span>
                <small>{new Date(attempt.created_at).toLocaleDateString('pt-BR')} · {formatClock(attempt.duration_seconds)}</small>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
