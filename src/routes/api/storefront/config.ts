import {createFileRoute} from '@tanstack/react-router';
import {publicAuthOptions} from '@/lib/authOptions';
import {computeFestivalRuntime} from '@/lib/storeDefaults';

export const Route = createFileRoute('/api/storefront/config')({
  server: {
    handlers: {
      GET: async () => {
        const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
        const {mergeStoreSettings} = await import('@/lib/storeDb.server');
        const {data} = await supabaseAdmin
          .from('store_settings')
          .select('*')
          .eq('id', 1)
          .maybeSingle();

        const settings = mergeStoreSettings(data);
        const festival = computeFestivalRuntime(settings.homepage.festivalBackdrop?.mode ?? 'auto');

        return Response.json({
          storeName: settings.storeName ?? 'Petals Crystal Store',
          brandLogoUrl: settings.brandLogoUrl ?? '',
          reviewsEnabled: settings.reviewsEnabled ?? true,
          auth: publicAuthOptions(settings.auth),
          currency: settings.currency,
          gateways: settings.gateways
            .filter((g) => g.enabled)
            .map((g) => ({
              id: g.id,
              name: g.name,
              subtitle: g.subtitle,
              mode: g.mode,
              isCod: Boolean(g.isCod),
              publicKeyOrMerchantId: g.publicKeyOrMerchantId,
            })),
          homepage: settings.homepage,
          menu: settings.menu,
          festival,
        });
      },
    },
  },
});