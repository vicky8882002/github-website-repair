import {useEffect, useState, type FormEvent} from 'react';
import {CheckCircle2, LogOut, Mail, Package, ShieldCheck, User} from 'lucide-react';
import {Authenticator} from './Authenticator';
import {SocialSignIn} from './SocialSignIn';
import {INITIAL_AUTH_OPTIONS, type PublicAuthOptions} from '@/lib/authOptions';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';
import type {CurrencyCode, CustomerProfile, Order} from '@/lib/storeTypes';
import {formatCurrency} from '@/lib/storeTypes';

interface CustomerAccountPageProps {
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onProfileChange?: (profile: CustomerProfile | null) => void;
  onBackHome: () => void;
}

type AuthTab = 'login' | 'register' | 'reset';

export function CustomerAccountPage({
  currency,
  rates,
  onProfileChange,
  onBackHome,
}: CustomerAccountPageProps) {
  const [authOptions, setAuthOptions] = useState<PublicAuthOptions>(INITIAL_AUTH_OPTIONS);
  const [tab, setTab] = useState<AuthTab>('login');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const loadSessionAndOrders = async () => {
    setLoading(true);
    const {
      data: {user},
    } = await supabase.auth.getUser();
    if (!user) {
      setProfile(null);
      setOrders([]);
      onProfileChange?.(null);
      setLoading(false);
      return;
    }

    const {data: profRow} = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    const mappedProfile: CustomerProfile = {
      id: user.id,
      name: profRow?.name || user.email?.split('@')[0] || 'Devotee',
      email: profRow?.email || user.email || '',
      phone: profRow?.phone || '',
      authProvider: 'email',
      createdAt: profRow?.created_at || user.created_at,
    };
    setProfile(mappedProfile);
    setName(mappedProfile.name);
    setPhone(mappedProfile.phone);
    onProfileChange?.(mappedProfile);

    const {data: orderRows} = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', {ascending: false});

    if (orderRows) {
      setOrders(
        orderRows.map((row) => ({
          id: row.id,
          orderNumber: row.order_number,
          customerName: row.customer_name,
          phone: row.phone,
          email: row.email,
          address: row.address,
          city: row.city,
          state: row.state,
          pinCode: row.pin_code,
          gotraNote: row.gotra_note,
          paymentMethod: row.payment_method === 'cod' ? 'cod' : 'prepaid',
          paymentGatewayId: row.payment_gateway_id as Order['paymentGatewayId'],
          paymentGatewayName: row.payment_gateway_name,
          paymentRef: row.payment_ref,
          displayCurrency: (row.display_currency || 'INR') as CurrencyCode,
          items: Array.isArray(row.items) ? (row.items as unknown as Order['items']) : [],
          subtotal: Number(row.subtotal),
          savings: Number(row.savings),
          shippingFee: Number(row.shipping_fee),
          totalAmount: Number(row.total_amount),
          status: (row.status || 'processing') as Order['status'],
          createdAt: row.created_at,
        })),
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadSessionAndOrders();
    void fetch('/api/storefront/config').then(r => r.json()).then(cfg => { if (cfg.auth) setAuthOptions(cfg.auth); });
    const changed = () => { void loadSessionAndOrders(); };
    window.addEventListener('petals-auth-change', changed);
    return () => window.removeEventListener('petals-auth-change', changed);
  }, []);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (tab === 'login') {
        const {error: err} = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      } else if (tab === 'register') {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        const {error: err} = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}`,
            data: {name: name.trim(), phone: phone.trim()},
          },
        });
        if (err) throw err;
        setNotice('Check your email inbox to verify your account, then sign in.');
      } else {
        const {error: err} = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) throw err;
        setNotice(
          'Password setup & verification link sent! Open the link in your email to set your password.',
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleProfileUpdate(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSubmitting(true);
    setError('');
    setNotice('');
    const {error: err} = await supabase
      .from('profiles')
      .update({name: name.trim(), phone: phone.trim(), updated_at: new Date().toISOString()})
      .eq('id', profile.id);
    setSubmitting(false);
    if (err) {
      setError(err.message);
    } else {
      setNotice('Profile updated.');
      void loadSessionAndOrders();
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setProfile(null);
    setOrders([]);
    onProfileChange?.(null);
  }

  if (loading) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-[#6B5D4D]">
        Loading your sanctum account...
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-[#E4D9C8] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F5EFE6] text-[#8A5A1E] mb-3">
              <User className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl text-[#1F1A16]">Devotee Account</h1>
            <p className="text-xs text-[#6B5D4D] mt-1">
              View your orders, track sacred deliveries, and manage your profile.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-[#FAF7F2] border border-[#E4D9C8] rounded-xl mb-6 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
                setNotice('');
              }}
              className={`py-2 rounded-lg transition ${tab === 'login' ? 'bg-white text-[#1F1A16] shadow-xs' : 'text-[#6B5D4D]'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError('');
                setNotice('');
              }}
              className={`py-2 rounded-lg transition ${tab === 'register' ? 'bg-white text-[#1F1A16] shadow-xs' : 'text-[#6B5D4D]'}`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('reset');
                setError('');
                setNotice('');
              }}
              className={`py-2 rounded-lg transition ${tab === 'reset' ? 'bg-white text-[#1F1A16] shadow-xs' : 'text-[#6B5D4D]'}`}
            >
              Forgot Password
            </button>
          </div>

          {tab === 'reset' && (
            <div className="mb-4 p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] text-xs text-[#5A4B3C] flex gap-2">
              <Mail className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A1E]" />
              <span>
                Existing store member or forgot password? Enter your email to verify ownership and
                choose a new password.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {tab !== 'reset' && <div className="mb-5"><SocialSignIn options={authOptions} onError={setError} /></div>}
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {tab === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E32] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD2BE] text-sm focus:outline-none focus:border-[#8A5A1E]"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E32] mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD2BE] text-sm focus:outline-none focus:border-[#8A5A1E]"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4A3E32] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD2BE] text-sm focus:outline-none focus:border-[#8A5A1E]"
                placeholder="you@example.com"
              />
            </div>

            {tab !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-[#4A3E32] mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD2BE] text-sm focus:outline-none focus:border-[#8A5A1E]"
                  placeholder="••••••••"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#1F1A16] text-white text-sm font-medium hover:bg-[#332B24] transition disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : tab === 'login'
                  ? 'Sign In'
                  : tab === 'register'
                    ? 'Create Account'
                    : 'Send Verification Link'}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackHome}
            className="w-full mt-4 text-xs text-[#6B5D4D] hover:text-[#1F1A16]"
          >
            ← Return to Storefront
          </button>
        </div>
      </section>
    );
  }

  return (
    <Authenticator enabled={authOptions.authenticator}>
    <section className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4D9C8] pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#8A5A1E] font-medium">
            Sacred Account
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#1F1A16]">
            Namaste, {profile.name}
          </h1>
          <p className="text-sm text-[#6B5D4D]">{profile.email}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#DFD2BE] text-xs font-medium text-[#4A3E32] hover:bg-white"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E4D9C8] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#1F1A16] font-medium">
            <ShieldCheck className="w-4 h-4 text-[#8A5A1E]" />
            Profile Details
          </div>
          {notice && <p className="text-xs text-emerald-700">{notice}</p>}
          {error && <p className="text-xs text-red-700">{error}</p>}
          <form onSubmit={handleProfileUpdate} className="space-y-3">
            <div>
              <label className="block text-xs text-[#6B5D4D] mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B5D4D] mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD2BE] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#1F1A16] text-white text-xs font-medium hover:bg-[#332B24]"
            >
              Save Changes
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white border border-[#E4D9C8] rounded-2xl p-6">
          <div className="flex items-center gap-2 text-[#1F1A16] font-medium mb-4">
            <Package className="w-4 h-4 text-[#8A5A1E]" />
            Your Orders ({orders.length})
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-[#6B5D4D] py-6">
              You haven&apos;t placed any orders while signed in yet.
            </p>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 rounded-xl border border-[#E4D9C8] bg-[#FAF7F2]/60 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#1F1A16]">
                      {order.orderNumber}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#EFE6D7] text-[#6B4614] capitalize">
                      {order.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B5D4D]">
                    {order.items.map((it) => `${it.productName} ×${it.quantity}`).join(', ')}
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E4D9C8]">
                    <span className="text-[#6B5D4D]">
                      {new Date(order.createdAt).toLocaleDateString('en-IN')} ·{' '}
                      {order.paymentGatewayName}
                    </span>
                    <span className="font-semibold text-[#1F1A16]">
                      {formatCurrency(order.totalAmount, currency, rates)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
    </Authenticator>
  );
}