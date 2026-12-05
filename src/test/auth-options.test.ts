import {describe, expect, it} from 'vitest';
import {INITIAL_AUTH_OPTIONS, needsAuthenticator, publicAuthOptions, visibleProviders} from '@/lib/authOptions';
import {DEFAULT_AUTH_CONFIG} from '@/lib/storeDefaults';
describe('Login options', () => {
  for (const provider of ['google', 'microsoft', 'lovable', 'oidc'] as const) {
    it(`${provider} can be switched on and off`, () => {
      expect(visibleProviders({...INITIAL_AUTH_OPTIONS, [provider]: true})).toContain(provider);
      expect(visibleProviders({...INITIAL_AUTH_OPTIONS, [provider]: false})).not.toContain(provider);
    });
  }
  it('admin social sign-in can be switched off independently', () => {
    expect(visibleProviders({...INITIAL_AUTH_OPTIONS, adminSso: false}, true)).toEqual([]);
    expect(visibleProviders({...INITIAL_AUTH_OPTIONS, adminSso: false})).toContain('google');
  });
  it('authenticator enrollment can be optional', () => {
    expect(publicAuthOptions({...DEFAULT_AUTH_CONFIG, authenticatorAppEnabled: false}).authenticator).toBe(false);
    expect(publicAuthOptions({...DEFAULT_AUTH_CONFIG, authenticatorAppEnabled: true}).authenticator).toBe(true);
  });
  it('enrolled accounts require a verified authenticator challenge', () => {
    expect(needsAuthenticator(true, 'aal1')).toBe(true);
    expect(needsAuthenticator(true, 'aal2')).toBe(false);
    expect(needsAuthenticator(false, 'aal1')).toBe(false);
  });
  it('public login settings do not disclose admin email lists', () => {
    expect(publicAuthOptions({...DEFAULT_AUTH_CONFIG, allowedAdminEmails: ['private@example.com']})).not.toHaveProperty('allowedAdminEmails');
  });
});
