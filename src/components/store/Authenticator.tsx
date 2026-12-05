import {ChangePassword} from './ChangePassword';
import {useEffect, useState, type FormEvent, type ReactNode} from 'react';
import {supabase} from '@/integrations/supabase/client';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';

export function Authenticator({enabled, children}: {enabled: boolean; children: ReactNode}) {
  const [checking, setChecking] = useState(true);
  const [factorId, setFactorId] = useState('');
  const [verified, setVerified] = useState(false);
  const [enrollment, setEnrollment] = useState<{id: string; qr: string; secret: string} | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function refresh() {
    const {data: factors, error: factorError} = await supabase.auth.mfa.listFactors();
    const {data: assurance, error: assuranceError} = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (factorError || assuranceError) {
      setError(factorError?.message ?? assuranceError?.message ?? 'Security check failed.');
      setChecking(false); return;
    }
    setFactorId(factors.totp.find(f => f.status === 'verified')?.id ?? '');
    setVerified(assurance.currentLevel === 'aal2');
    setChecking(false);
  }
  useEffect(() => { void refresh(); }, []);
  async function enroll() {
    setBusy(true); setError('');
    const {data, error: err} = await supabase.auth.mfa.enroll({factorType: 'totp', friendlyName: `Authenticator ${Date.now()}`});
    if (err) setError(err.message);
    else setEnrollment({id: data.id, qr: data.totp.qr_code, secret: data.totp.secret});
    setBusy(false);
  }
  async function verify(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    const {error: err} = await supabase.auth.mfa.challengeAndVerify({factorId: enrollment?.id ?? factorId, code});
    if (err) setError(err.message);
    else { setEnrollment(null); setCode(''); await refresh(); }
    setBusy(false);
  }
  async function remove() {
    setBusy(true); setError('');
    const {error: err} = await supabase.auth.mfa.unenroll({factorId});
    if (err) setError(err.message); else await refresh();
    setBusy(false);
  }
  const challenge = Boolean(factorId && !verified);
  if (checking) return <p className="p-6 text-center text-muted-foreground">Checking account security…</p>;
  return <>
    {(enabled || factorId || enrollment || error) && <section className="mx-auto max-w-lg p-6 space-y-4 text-foreground">
      <h2 className="font-display text-2xl">{challenge ? 'Verify your sign-in' : 'Authenticator app'}</h2>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {enrollment && <><img src={enrollment.qr} alt="Authenticator setup QR code" className="size-48" /><p className="break-all font-mono text-sm">{enrollment.secret}</p></>}
      {(challenge || enrollment) ? <form onSubmit={verify} className="space-y-3">
        <label htmlFor="authenticator-code">Authenticator code</label>
        <Input id="authenticator-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} />
        <Button disabled={busy} type="submit">Verify code</Button>
        {enrollment && <Button type="button" variant="ghost" disabled={busy} onClick={async () => {
          const result = await supabase.auth.mfa.unenroll({factorId: enrollment.id});
          if (result.error) setError(result.error.message); else setEnrollment(null);
        }}>Cancel setup</Button>}
        {challenge && <Button type="button" variant="ghost" onClick={() => void supabase.auth.signOut()}>Sign out</Button>}
      </form> : factorId ? <Button variant="outline" disabled={busy} onClick={() => void remove()}>Disable authenticator</Button>
        : enabled && <Button variant="outline" disabled={busy} onClick={() => void enroll()}>Set up authenticator</Button>}
    </section>}
    {!challenge && !error && <><section className="mx-auto max-w-lg p-6"><ChangePassword /></section>{children}</>}
  </>;
}
