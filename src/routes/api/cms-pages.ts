import {createFileRoute} from '@tanstack/react-router';

export const Route = createFileRoute('/api/cms-pages')({
  server: {
    handlers: {
      GET: async () => {
        const {createPublicSupabaseClient} = await import('@/lib/storeDb.server');
        const supabase = createPublicSupabaseClient();
        const {data} = await supabase
          .from('cms_pages')
          .select('*')
          .eq('published', true)
          .order('updated_at', {ascending: false});
        return Response.json({
          pages: (data ?? []).map((p) => ({
            id: p.id,
            title: p.title,
            slug: p.slug,
            contentType: p.content_type,
            excerpt: p.excerpt,
            body: p.body,
            updatedAt: p.updated_at,
          })),
        });
      },
    },
  },
});