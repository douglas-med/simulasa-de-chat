import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/auth-provider';
import './login.css';

export const Route = createFileRoute('/login')({ component: LoginPage });

function LoginPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    if (mode === 'signup') {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: new URL('/', window.location.origin).href,
          data: { display_name: name.trim() },
        },
      });
      if (signUpError) setError(signUpError.message);
      else if (data.session) await navigate({ to: '/' });
      else setNotice('Confira seu e-mail para confirmar a conta e então entrar.');
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) setError(signInError.message);
      else await navigate({ to: '/' });
    }
    setBusy(false);
  }

  return <main className="auth-page">
    <div className="auth-orb auth-orb-one"/><div className="auth-orb auth-orb-two"/>
    <section className="auth-card">
      <div className="auth-brand"><span className="auth-brand-mark"><Stethoscope size={24}/></span><span>Clínica<br/><em>Virtual.</em></span></div>
      <span className="auth-kicker">ESPAÇO DE APRENDIZAGEM</span>
      <h1>{mode === 'signin' ? 'Bom ter você de volta.' : 'Comece sua jornada.'}</h1>
      <p className="auth-intro">{mode === 'signin' ? 'Entre para continuar praticando e acompanhar sua evolução.' : 'Crie sua conta para salvar seu histórico e seu desempenho.'}</p>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'signup' && <div className="auth-field"><Label htmlFor="display-name">Nome</Label><Input id="display-name" autoComplete="name" value={name} onChange={event=>setName(event.target.value)} required minLength={2} maxLength={80} placeholder="Como devemos chamar você?"/></div>}
        <div className="auth-field"><Label htmlFor="email">E-mail</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} required placeholder="voce@exemplo.com"/></div>
        <div className="auth-field"><Label htmlFor="password">Senha</Label><Input id="password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={event=>setPassword(event.target.value)} required minLength={6} placeholder="Pelo menos 6 caracteres"/></div>
        {error&&<p className="auth-error" role="alert">{error}</p>}{notice&&<p className="auth-notice" role="status">{notice}</p>}
        <Button className="auth-submit" type="submit" disabled={busy}>{busy?'Aguarde…':mode==='signin'?'Entrar na minha conta':'Criar minha conta'}<ArrowRight size={17}/></Button>
      </form>
      <div className="auth-switch">{mode==='signin'?'Ainda não tem uma conta?':'Já possui uma conta?'} <button type="button" onClick={()=>{setMode(mode==='signin'?'signup':'signin');setError('');setNotice('')}}>{mode==='signin'?'Criar conta':'Entrar'}</button></div>
      <p className="auth-privacy">Cada conta mantém o histórico e o desempenho separados.</p>
    </section>
    <p className="auth-footer">Clínica Virtual · Simulação educacional com casos fictícios</p>
  </main>;
}
