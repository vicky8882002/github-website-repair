import type {AuthSecurityConfig} from '@/lib/storeTypes';

export type SignInProvider = 'google' | 'microsoft' | 'lovable' | 'oidc';
export type PublicAuthOptions = Record<SignInProvider, boolean> & {
  authenticator: boolean;
  adminSso: boolean;
};
export const INITIAL_AUTH_OPTIONS: PublicAuthOptions = {
  google: true, microsoft: true, lovable: true, oidc: false,
  authenticator: true, adminSso: true,
};
export function publicAuthOptions(auth: AuthSecurityConfig): PublicAuthOptions {
  return {
    google: auth.googleLoginEnabled,
    microsoft: auth.microsoftLoginEnabled,
    lovable: auth.lovableLoginEnabled ?? true,
    oidc: auth.oidcLoginEnabled ?? false,
    authenticator: auth.authenticatorAppEnabled,
    adminSso: auth.allowAdminSso,
  };
}
export function visibleProviders(options: PublicAuthOptions, admin = false): SignInProvider[] {
  if (admin && !options.adminSso) return [];
  return (['google', 'microsoft', 'lovable', 'oidc'] as const).filter(provider => options[provider]);
}

export function needsAuthenticator(verifiedFactor: boolean, assurance: unknown): boolean {
  return verifiedFactor && assurance !== 'aal2';
}
