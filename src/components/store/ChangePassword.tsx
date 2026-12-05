import {useState, type FormEvent} from 'react';
import {supabase} from '@/integrations/supabase/client';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
export function ChangePassword() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    if (password !== confirm) {setMessage('Passwords do not match.'); setBusy(false); return;}
    const {error} = await supabase.auth.updateUser({password, current_password: current});
    setMessage(error?.message ?? 'Password changed.');
    if (!error) {setCurrent(''); setPassword(''); setConfirm('');}
    setBusy(false);
  }
  return <form onSubmit={submit} className="space-y-3 border-t border-border pt-5 text-foreground">
    <h2 className="font-display text-2xl">Change password</h2>
    <label className="block space-y-2">Current password<Input type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} /></label>
    <label className="block space-y-2">New password<Input type="password" autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} /></label>
    <label className="block space-y-2">Confirm new password<Input type="password" autoComplete="new-password" minLength={6} required value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
    {message && <p role="status" className="text-sm">{message}</p>}
    <Button disabled={busy} type="submit">Change password</Button>
  </form>;
}
