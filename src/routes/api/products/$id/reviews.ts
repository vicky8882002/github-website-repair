import {createFileRoute} from '@tanstack/react-router';

export const Route = createFileRoute('/api/products/$id/reviews')({
  server: {
    handlers: {
      GET: async ({params}) => {
        const {createPublicSupabaseClient, mapReviewRow} = await import('@/lib/storeDb.server');
        const supabase = createPublicSupabaseClient();
        const {data, error} = await supabase
          .from('product_reviews')
          .select('*')
          .eq('product_id', params.id)
          .order('created_at', {ascending: false});

        if (error) {
          return Response.json({error: 'Failed to load reviews'}, {status: 500});
        }
        return Response.json({reviews: (data ?? []).map(mapReviewRow)});
      },
      POST: async ({params, request}) => {
        const body = (await request.json().catch(() => ({}))) as {
          customerName?: string;
          customerEmail?: string;
          rating?: number;
          title?: string;
          comment?: string;
        };
        const customerName = String(body.customerName ?? '').trim();
        const comment = String(body.comment ?? '').trim();
        const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating ?? 5))));

        if (customerName.length < 2 || comment.length < 3) {
          return Response.json(
            {error: 'Please enter your name and a review comment.'},
            {status: 400},
          );
        }

        const {createPublicSupabaseClient, mapReviewRow} = await import('@/lib/storeDb.server');
        const supabase = createPublicSupabaseClient();
        const {data, error} = await supabase
          .from('product_reviews')
          .insert({
            product_id: params.id,
            customer_name: customerName.slice(0, 120),
            customer_email: String(body.customerEmail ?? '').trim().slice(0, 150),
            rating,
            title: String(body.title ?? '').trim().slice(0, 140),
            comment: comment.slice(0, 1500),
            verified_devotee: false,
          })
          .select('*')
          .single();

        if (error || !data) {
          return Response.json({error: 'Could not save review'}, {status: 400});
        }

        return Response.json({review: mapReviewRow(data)}, {status: 201});
      },
    },
  },
});