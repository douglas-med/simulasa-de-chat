import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { OsceStation, OsceVariant } from '@/lib/osce';
import { volvoDialogueActions, volvoWrittenActions } from '@/lib/osce-volvo-checklist';
import type { Log } from './osce-types';

export function OsceVolvoActions({ station, variant, logs, values, onChange, onPerform, onExams }: {
  station: OsceStation;
  variant: OsceVariant | undefined;
  logs: Log[];
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  onPerform: (id: string) => void;
  onExams: () => void;
}) {
  const actions = station.actions.filter(({ id }) => !volvoDialogueActions.has(id) && id !== 'viewer');
  const categories = [...new Set(actions.map(({ category }) => category))];
  return <div className="osce-actions-body">
    <p className="subtext">Use a conversa para se apresentar, investigar os sintomas, pedir concordância para o exame e explicar o plano ao paciente. Os textos abaixo são registrados ao finalizar.</p>
    {categories.map((category) => <div key={category} className="osce-action-group">
      <h3>{category}</h3>
      {actions.filter((item) => item.category === category).map((item) => {
        const done = logs.some((log) => log.actionId === item.id && log.status === 'done');
        const written = volvoWrittenActions.has(item.id) || Boolean(variant?.expectedAnswers?.[item.id]);
        const needsExam = item.id === 'coffee' && !logs.some((log) => log.actionId === 'viewer' && log.status === 'done');
        return <div className="osce-action-row" key={item.id}>
          <div className="osce-action-copy">
            <strong>{item.label}</strong>
            {written && <Textarea className="mt-2 min-h-16" aria-label={item.label} placeholder={needsExam ? 'Consulte a radiografia antes de registrar sua interpretação.' : 'Escreva sua resposta'} value={values[item.id] ?? ''} maxLength={1000} disabled={needsExam} onChange={(event) => onChange(item.id, event.target.value)} />}
          </div>
          {!written && <div className="osce-action-buttons"><Button size="sm" variant="outline" disabled={done && item.id !== 'tests'} onClick={item.id === 'tests' ? onExams : () => onPerform(item.id)}>{item.id === 'tests' ? 'Ir à radiografia' : done ? 'Executada' : 'Executar'}</Button></div>}
        </div>;
      })}
    </div>)}
  </div>;
}
