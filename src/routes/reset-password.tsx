import {useEffect, useState, type FormEvent} from 'react';
import {createFileRoute} from '@tanstack/react-router';
import {supabase} from '@/integrations/supabase/client';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
export const Route = createFileRoute('/reset-password')({
  head: () => ({meta: [
    {title: 'Reset Password — Petals Crystal Store'},
    {name: 'description', content: 'Securely reset your Petals Crystal Store account password.'},
    {property: 'og:title', content: 'Reset Password — Petals Crystal Store'},
    {property: 'og:description', content: 'Recover access to your Petals Crystal Store account.'},
    {property: 'og:type', content: 'website'}, {name: 'twitter:card', content: 'summary'},
  ]}), component: ResetPassword,
});
function ResetPassword() {
  const [recovery, setRecovery] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (['recovery', 'invite'].includes(hash.get('type') ?? '')) setRecovery(true);
    const recovered = () => setRecovery(true);
    window.addEventListener('petals-password-recovery', recovered);
    return () => window.removeEventListener('petals-password-recovery', recovered);
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (recovery) {
        if (password !== confirmation) throw new Error('Passwords do not match.');
        const {error: err} = await supabase.auth.updateUser({password});
        if (err) throw err;
        await supabase.auth.signOut();
        setRecovery(false); setPassword(''); setConfirmation('');
        setNotice('Password updated. You can now sign in with your new password.');
      } else {
        const {error: err} = await supabase.auth.resetPasswordForEmail(email.trim(), {redirectTo: `${window.location.origin}/reset-password`});
        if (err) throw err;
        setNotice('If an account exists for this email, a password-reset link has been sent.');
      }
    } catch (err) {setError(err instanceof Error ? err.message : 'Password recovery failed.');}
    finally {setBusy(false);}
  }
  return <main className="min-h-screen bg-background px-4 py-16 text-foreground"><section className="mx-auto max-w-md space-y-5">
    <h1 className="font-display text-3xl">{recovery ? 'Choose a new password' : 'Forgot password'}</h1>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    <form onSubmit={submit} className="space-y-4">
      {recovery ? <>
        <label className="block space-y-2">New password<Input type="password" autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <label className="block space-y-2">Confirm password<Input type="password" autoComplete="new-password" minLength={6} required value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
      </> : <label className="block space-y-2">Email address<Input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>}
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : recovery ? 'Save new password' : 'Send reset link'}</Button>
    </form>
    <Button asChild variant="link"><a href="/account">Customer sign-in</a></Button>
    <Button asChild variant="link"><a href="/login-admin">Admin sign-in</a></Button>
  </section></main>;
}
