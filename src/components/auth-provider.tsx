import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  displayName: string;
  loading: boolean;
  refreshProfile: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setDisplayName('');
      setLoading(false);
      if (nextSession?.user) {
        const userId = nextSession.user.id;
        queueMicrotask(() => {
          void supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle().then(({ data }) => {
            if (active && data) setDisplayName(data.display_name);
          });
        });
      }
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session?.user) {
        const userId = data.session.user.id;
        void supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle().then(({ data: profile }) => {
          if (active && profile) setDisplayName(profile.display_name);
        });
      }
      setLoading(false);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function refreshProfile() {
    if (!session?.user) return;
    const { data } = await supabase.from('profiles').select('display_name').eq('id', session.user.id).maybeSingle();
    if (data) setDisplayName(data.display_name);
  }

  return <AuthContext.Provider value={{ session, user: session?.user ?? null, displayName: displayName || session?.user.email?.split('@')[0] || '', loading, refreshProfile }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return context;
}
