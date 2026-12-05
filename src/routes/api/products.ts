import {createFileRoute} from '@tanstack/react-router';

export const Route = createFileRoute('/api/products')({
  server: {
    handlers: {
      GET: async ({request}) => {
        const {createPublicSupabaseClient, mapProductRow, mapReviewRow} = await import(
          '@/lib/storeDb.server'
        );
        const supabase = createPublicSupabaseClient();
        const url = new URL(request.url);
        const category = url.searchParams.get('category')?.trim();
        const search = url.searchParams.get('search')?.trim().toLowerCase();

        let query = supabase
          .from('products')
          .select('*')
          .eq('status', 'published')
          .order('featured', {ascending: false})
          .order('created_at', {ascending: true});

        if (category && category.toLowerCase() !== 'all') {
          query = query.ilike('category', category);
        }

        const {data: productRows, error} = await query;
        if (error) {
          return Response.json({error: 'Failed to load products'}, {status: 500});
        }

        const {data: reviewRows} = await supabase
          .from('product_reviews')
          .select('*')
          .order('created_at', {ascending: false});

        const reviewsByProduct = new Map<string, ReturnType<typeof mapReviewRow>[]>();
        for (const row of reviewRows ?? []) {
          const list = reviewsByProduct.get(row.product_id) ?? [];
          list.push(mapReviewRow(row));
          reviewsByProduct.set(row.product_id, list);
        }

        let products = (productRows ?? []).map((row) =>
          mapProductRow(row, reviewsByProduct.get(row.id) ?? []),
        );

        if (search) {
          products = products.filter(
            (p) =>
              p.name.toLowerCase().includes(search) ||
              p.category.toLowerCase().includes(search) ||
              p.shortDescription.toLowerCase().includes(search) ||
              p.sku.toLowerCase().includes(search),
          );
        }

        return Response.json({products});
      },
    },
  },
});