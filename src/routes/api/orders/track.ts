import {createFileRoute} from '@tanstack/react-router';

export const Route = createFileRoute('/api/orders/track')({
  server: {
    handlers: {
      POST: async ({request}) => {
        const body = (await request.json().catch(() => ({}))) as {
          orderNumber?: string;
          contact?: string;
          phone?: string;
          email?: string;
        };
        const orderNumber = String(body.orderNumber ?? '').trim().toUpperCase();
        const contact = String(body.contact ?? body.phone ?? body.email ?? '').trim().toLowerCase();

        if (!orderNumber) {
          return Response.json({error: 'Please enter your Order Number.'}, {status: 400});
        }

        const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
        const {mapOrderRow} = await import('@/lib/storeDb.server');

        const {data: row, error} = await supabaseAdmin
          .from('orders')
          .select('*')
          .ilike('order_number', orderNumber)
          .maybeSingle();

        if (error || !row) {
          return Response.json(
            {error: 'No order found with that Order Number. Please check and try again.'},
            {status: 404},
          );
        }

        if (contact) {
          const cleanContactDigits = contact.replace(/\D/g, '');
          const cleanOrderPhone = row.phone.replace(/\D/g, '');
          const emailMatch = row.email && row.email.toLowerCase() === contact;
          const phoneMatch =
            cleanContactDigits.length >= 6 && cleanOrderPhone.endsWith(cleanContactDigits.slice(-6));
          if (!emailMatch && !phoneMatch) {
            return Response.json(
              {error: 'Order number found, but the phone or email does not match our records.'},
              {status: 403},
            );
          }
        }

        return Response.json({order: mapOrderRow(row)});
      },
    },
  },
});