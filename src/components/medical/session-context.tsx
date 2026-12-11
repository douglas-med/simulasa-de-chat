import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/components/auth-provider';
import { supabase } from '@/integrations/supabase/client';
import { environments } from '@/lib/simulation';

export type Session = {
  id: string;
  name: string;
  environment: string;
  date: string;
  duration: string;
  score: number | null;
  competencies: Record<string, number>;
  feedback: string | null;
};
type SessionContextValue = { sessions: Session[]; addSession: (session: Session) => void; refreshSessions: () => Promise<void> };
const SessionContext = createContext<SessionContextValue>({ sessions: [], addSession: () => {}, refreshSessions: async () => {} });

export function SessionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);

  async function refreshSessions() {
    if (!user) {
      setSessions([]);
      return;
    }
    const { data: storedSessions, error } = await supabase
      .from('simulation_sessions')
      .select('id, environment_id, duration_seconds, completed_at, clinical_cases(chief_complaint)')
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false });
    if (error || !storedSessions) {
      setSessions([]);
      return;
    }
    if (!storedSessions.length) {
      setSessions([]);
      return;
    }
    const ids = storedSessions.map((session) => session.id);
    const { data: assessments } = await supabase
      .from('session_assessments')
      .select('session_id, overall_score, competency_scores, feedback')
      .eq('user_id', user.id)
      .in('session_id', ids);
    const assessmentById = new Map((assessments ?? []).map((assessment) => [assessment.session_id, assessment]));
    setSessions(storedSessions.map((session) => {
      const assessment = assessmentById.get(session.id);
      const env = environments.find((item) => item.id === session.environment_id);
      return {
        id: session.id,
        name: session.clinical_cases?.[0]?.chief_complaint ?? 'Simulação clínica',
        environment: env?.name ?? session.environment_id,
        date: new Date(session.completed_at).toLocaleDateString('pt-BR'),
        duration: `${Math.max(1, Math.ceil(session.duration_seconds / 60))} min`,
        score: assessment?.overall_score ?? null,
        competencies: (assessment?.competency_scores as Record<string, number> | undefined) ?? {},
        feedback: assessment?.feedback ?? null,
      };
    }));
  }

  useEffect(() => { void refreshSessions(); }, [user?.id]);

  function addSession(session: Session) {
    setSessions((previous) => [session, ...previous]);
  }

  return <SessionContext.Provider value={{ sessions, addSession, refreshSessions }}>{children}</SessionContext.Provider>;
}

export function useSessions() { return useContext(SessionContext); }
