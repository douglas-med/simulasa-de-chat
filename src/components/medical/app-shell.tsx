import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { LayoutDashboard, MessagesSquare, History, ChartNoAxesCombined, Stethoscope, Hospital, HeartHandshake, Siren, PanelLeft, ArrowUpRight, Bell, GraduationCap, X, LogOut, ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { environments } from '@/lib/simulation';
import { useAuth } from '@/components/auth-provider';
import { supabase } from '@/integrations/supabase/client';

const OVERLAY_QUERY = '(max-width: 1024px)';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const { user, displayName, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [notifications, setNotifications] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(OVERLAY_QUERY);
    const update = () => { setOverlay(media.matches); setCollapsed(media.matches); };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!loading && !user && pathname !== '/login') void navigate({ to: '/login' });
    else if (!loading && user && pathname === '/login') void navigate({ to: '/' });
  }, [loading, user, pathname, navigate]);

  useEffect(() => { if (overlay) setCollapsed(true); setNotifications(false); }, [pathname, overlay]);

  const menuOpen = overlay && !collapsed;
  useEffect(() => {
    if (!menuOpen && !notifications) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setNotifications(false);
      if (overlay) setCollapsed(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, notifications, overlay]);

  if (pathname === '/login') return <>{children}</>;
  if (loading || !user) return <main className="page"><p className="subtext">Carregando sua conta…</p></main>;

  const titles: Record<string, string> = { '/': 'Visão geral', '/simulacao': 'Simulação de atendimento', '/osce': 'Treinamento OSCE', '/historico': 'Histórico de simulações', '/desempenho': 'Meu desempenho' };
  const nav = [
    { to: '/' as const, label: 'Visão geral', icon: LayoutDashboard },
    { to: '/simulacao' as const, label: 'Nova simulação', icon: MessagesSquare },
    { to: '/osce' as const, label: 'Treinamento OSCE', icon: ClipboardCheck },
    { to: '/historico' as const, label: 'Histórico', icon: History },
    { to: '/desempenho' as const, label: 'Meu desempenho', icon: ChartNoAxesCombined },
  ];
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'US';
  const compact = collapsed && !overlay;
  const closeIfOverlay = () => { if (overlay) setCollapsed(true); };

  return <div className="app-shell">
    {menuOpen && <button type="button" className="sidebar-backdrop" aria-label="Fechar menu lateral" onClick={() => setCollapsed(true)} />}
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${overlay ? 'overlay' : ''}`} inert={overlay && collapsed} aria-label="Navegação lateral">
      <div className="flex items-center justify-between">
        <Link to="/" className="brand" aria-label="Clínica Virtual início" onClick={closeIfOverlay}><span className="brand-mark"><Stethoscope size={23} /></span>{!compact && <span className="text-[18px] leading-tight">Clínica<br /><em>Virtual.</em></span>}</Link>
        {overlay && <Button variant="ghost" size="icon" aria-label="Fechar menu lateral" onClick={() => setCollapsed(true)}><X size={18} /></Button>}
      </div>
      {!compact && <div className="sidebar-label">ESPAÇO DE APRENDIZAGEM</div>}
      <nav className={compact ? 'mt-9' : 'mt-1'} aria-label="Menu principal">{nav.map((item) => <Link key={item.to} to={item.to} title={item.label} onClick={closeIfOverlay} className={`nav-item ${pathname === item.to ? 'active' : ''}`}><item.icon />{!compact && item.label}</Link>)}</nav>
      {!compact && <div className="sidebar-label">AMBIENTES DE ATENDIMENTO</div>}
      <nav className={compact ? 'mt-8' : ''} aria-label="Ambientes">{environments.map((env, index) => { const Icon = index === 0 ? Hospital : index === 1 ? HeartHandshake : Siren; return <Link key={env.id} to="/simulacao" search={{ ambiente: env.id }} onClick={closeIfOverlay} className="nav-item" title={env.fullName}><Icon />{!compact && <>{env.name}<ArrowUpRight className="ml-auto size-3!" /></>}</Link>; })}</nav>
      <div className="sidebar-footer">
        {!compact && <div className="practice-note"><GraduationCap size={21} className="text-primary" /><strong>Pratique hoje. Cuide melhor amanhã.</strong><span className="text-muted-foreground">Um novo caso, uma nova oportunidade de evoluir.</span></div>}
        <div className="profile"><div className="avatar">{initials}</div>{!compact && <><div className="min-w-0"><div className="text-xs font-bold truncate">{displayName}</div><div className="text-[10px] text-muted-foreground mt-1 truncate">{user.email}</div></div><button type="button" className="ml-auto rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Sair da conta" title="Sair" onClick={() => void supabase.auth.signOut()}><LogOut size={16} /></button></>}</div>
      </div>
    </aside>
    <div className={`app-body ${collapsed && !overlay ? 'is-collapsed' : ''}`}>
      <header className="topbar">
        <div className="topbar-title"><Button variant="ghost" size="icon" aria-label="Alternar menu lateral" aria-expanded={!collapsed} title="Alternar menu lateral" onClick={() => setCollapsed(!collapsed)}><PanelLeft size={18} /></Button><span>{titles[pathname] ?? 'Clínica Virtual'}</span></div>
        <div className="topbar-actions">
          <span className="demo-badge"><i />Área pessoal</span>
          <div className="relative">
            <Button variant="ghost" size="icon" aria-label="Notificações" aria-expanded={notifications} title="Notificações" onClick={() => setNotifications(!notifications)}><Bell size={18} /></Button>
            {notifications && <>
              <button type="button" className="popover-backdrop" aria-label="Fechar notificações" onClick={() => setNotifications(false)} />
              <div className="absolute right-0 top-12 z-40 w-64 rounded-lg border bg-card p-5 shadow-sm"><div className="flex items-center justify-between"><strong className="text-sm">Notificações</strong><Button size="icon" variant="ghost" aria-label="Fechar notificações" onClick={() => setNotifications(false)}><X /></Button></div><p className="subtext">Você está em dia. Nenhuma notificação por enquanto.</p></div>
            </>}
          </div>
          <span className="h-6 border-l" />
          <div className="avatar" title={displayName}>{initials}</div>
        </div>
      </header>
      {children}
    </div>
  </div>;
}
