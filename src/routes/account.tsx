import {useEffect, useState} from 'react';
import {createFileRoute, useNavigate} from '@tanstack/react-router';
import {CustomerAccountPage} from '@/components/store/CustomerAccountPage';
import {DEFAULT_CURRENCY_CONFIG, type CurrencyConfig} from '@/lib/storeTypes';
export const Route = createFileRoute('/account')({
  head: () => ({meta: [
    {title: 'Your Account — Petals Crystal Store'},
    {name: 'description', content: 'Sign in and manage your Petals Crystal Store account and orders.'},
    {property: 'og:title', content: 'Your Account — Petals Crystal Store'},
    {property: 'og:description', content: 'Your Petals Crystal Store account and orders.'},
    {property: 'og:type', content: 'website'}, {name: 'twitter:card', content: 'summary'},
  ]}), component: Account,
});
function Account() {
  const navigate = useNavigate();
  const [currency, setCurrency] = useState<CurrencyConfig>(DEFAULT_CURRENCY_CONFIG);
  useEffect(() => {void fetch('/api/storefront/config').then(r => r.json()).then(cfg => {if (cfg.currency) setCurrency(cfg.currency);});}, []);
  return <CustomerAccountPage currency={currency.defaultCurrency} rates={currency.rates} onBackHome={() => void navigate({to: '/'})}
    onProfileChange={profile => {
      if (profile && sessionStorage.getItem('petals_auth_destination') === '/login-admin') {
        sessionStorage.removeItem('petals_auth_destination'); void navigate({to: '/login-admin'});
      }
    }} />;
}
