import {createFileRoute} from '@tanstack/react-router';

export const Route = createFileRoute('/api/coupons/validate')({
  server: {
    handlers: {
      POST: async ({request}) => {
        const body = (await request.json().catch(() => ({}))) as {
          code?: string;
          subtotal?: number;
        };
        const code = String(body.code ?? '').trim().toUpperCase();
        const subtotal = Math.max(0, Number(body.subtotal ?? 0));
        if (!code) {
          return Response.json({error: 'Enter a coupon code.'}, {status: 400});
        }

        const {createPublicSupabaseClient} = await import('@/lib/storeDb.server');
        const supabase = createPublicSupabaseClient();
        const {data: coupon} = await supabase
          .from('coupons')
          .select('*')
          .eq('code', code)
          .eq('active', true)
          .maybeSingle();

        if (!coupon) {
          return Response.json({error: 'Coupon code is invalid or inactive.'}, {status: 404});
        }
        if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= Date.now()) {
          return Response.json({error: 'This coupon has expired.'}, {status: 400});
        }
        if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
          return Response.json({error: 'This coupon has reached its usage limit.'}, {status: 400});
        }
        if (subtotal < Number(coupon.min_order_amount)) {
          return Response.json(
            {error: `Minimum order of ₹${coupon.min_order_amount} required for ${coupon.code}.`},
            {status: 400},
          );
        }

        const discountAmount =
          coupon.discount_type === 'percent'
            ? Math.round((subtotal * Number(coupon.discount_value)) / 100)
            : Math.min(subtotal, Number(coupon.discount_value));

        return Response.json({
          valid: true,
          code: coupon.code,
          discountAmount,
          freeShipping: coupon.free_shipping,
          label:
            coupon.discount_type === 'percent'
              ? `${coupon.discount_value}% off`
              : `₹${coupon.discount_value} off`,
        });
      },
    },
  },
});