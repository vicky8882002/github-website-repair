import {createFileRoute} from '@tanstack/react-router';

export const Route = createFileRoute('/api/notifications/subscribe')({
  server: {
    handlers: {
      POST: async ({request}) => {
        const body = (await request.json().catch(() => ({}))) as {
          email?: string;
          productId?: string;
          productName?: string;
          type?: 'restock' | 'new_arrival';
        };
        const email = String(body.email ?? '').trim().toLowerCase();
        if (!email || !email.includes('@')) {
          return Response.json({error: 'Please enter a valid email address.'}, {status: 400});
        }

        const {createPublicSupabaseClient} = await import('@/lib/storeDb.server');
        const supabase = createPublicSupabaseClient();
        const {error} = await supabase.from('product_notifications').insert({
          email: email.slice(0, 150),
          product_id: String(body.productId ?? '').slice(0, 120),
          product_name: String(body.productName ?? 'New Sanctum Arrival').slice(0, 200),
          type: body.type === 'new_arrival' ? 'new_arrival' : 'restock',
        });

        if (error) {
          return Response.json({error: 'Could not save your alert subscription.'}, {status: 500});
        }

        return Response.json({
          ok: true,
          message: 'Subscribed! We will notify you as soon as this batch arrives.',
        });
      },
    },
  },
});