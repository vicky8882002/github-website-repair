import {createFileRoute} from '@tanstack/react-router';

export const Route = createFileRoute('/api/contact')({
  server: {
    handlers: {
      POST: async ({request}) => {
        const body = (await request.json().catch(() => ({}))) as {
          name?: string;
          email?: string;
          phone?: string;
          subject?: string;
          message?: string;
        };

        const name = String(body.name ?? '').trim();
        const email = String(body.email ?? '').trim().toLowerCase();
        const phone = String(body.phone ?? '').trim();
        const subject = String(body.subject ?? 'General Sanctum Inquiry').trim();
        const message = String(body.message ?? '').trim();

        if (!name || !email || !message) {
          return Response.json(
            {error: 'Name, email, and message are required.'},
            {status: 400},
          );
        }

        const {createPublicSupabaseClient} = await import('@/lib/storeDb.server');
        const supabase = createPublicSupabaseClient();
        const {error} = await supabase.from('contact_inquiries').insert({
          name: name.slice(0, 150),
          email: email.slice(0, 150),
          phone: phone.slice(0, 30),
          subject: subject.slice(0, 200),
          message: message.slice(0, 3000),
          email_status: 'recorded',
        });

        if (error) {
          return Response.json({error: 'Could not save your inquiry. Please try again.'}, {status: 500});
        }

        return Response.json({
          ok: true,
          message: 'Namaste! Your inquiry has been received. Our curators will reply within 24 hours.',
        });
      },
    },
  },
});