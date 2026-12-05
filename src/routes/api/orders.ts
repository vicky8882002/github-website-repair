import {createFileRoute} from '@tanstack/react-router';
import {validateOrderPhone} from '@/lib/phoneValidation';
import {DEFAULT_GATEWAYS} from '@/lib/storeDefaults';
import type {
  CurrencyCode,
  IndianGatewayId,
  OrderLineItem,
  PaymentMethod,
  ProductVariant,
} from '@/lib/storeTypes';

export const Route = createFileRoute('/api/orders')({
  server: {
    handlers: {
      POST: async ({request}) => {
        const body = (await request.json().catch(() => ({}))) as {
          customerName?: string;
          phone?: string;
          email?: string;
          address?: string;
          city?: string;
          state?: string;
          pinCode?: string;
          gotraNote?: string;
          paymentMethod?: PaymentMethod;
          paymentGatewayId?: IndianGatewayId;
          displayCurrency?: CurrencyCode;
          couponCode?: string;
          items?: Array<{productId: string; variantId?: string; quantity: number}>;
        };

        const customerName = String(body.customerName ?? '').trim();
        const phone = String(body.phone ?? '').trim();
        const email = String(body.email ?? '').trim().toLowerCase();
        const address = String(body.address ?? '').trim();
        const city = String(body.city ?? '').trim();
        const state = String(body.state ?? '').trim();
        const pinCode = String(body.pinCode ?? '').replace(/\D/g, '');
        const itemsInput = Array.isArray(body.items) ? body.items : [];

        if (!customerName || !phone || !address || !city || pinCode.length < 5) {
          return Response.json(
            {error: 'Please fill in all required shipping details (name, phone, address, city, PIN code).'},
            {status: 400},
          );
        }
        const phoneCheck = validateOrderPhone(phone);
        if (!phoneCheck.valid) {
          return Response.json({error: phoneCheck.error ?? 'Invalid mobile phone number.'}, {status: 400});
        }
        if (itemsInput.length === 0) {
          return Response.json({error: 'Your sacred cart is empty.'}, {status: 400});
        }

        const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
        const {mapOrderRow} = await import('@/lib/storeDb.server');

        // Optional authenticated user attribution
        let userId: string | null = null;
        const authHeader = request.headers.get('Authorization');
        if (authHeader?.startsWith('Bearer ')) {
          const token = authHeader.slice(7).trim();
          if (token) {
            const {data: userData} = await supabaseAdmin.auth.getUser(token);
            if (userData?.user?.id) {
              userId = userData.user.id;
            }
          }
        }

        const productIds = Array.from(new Set(itemsInput.map((i) => i.productId)));
        const {data: productRows, error: prodErr} = await supabaseAdmin
          .from('products')
          .select('*')
          .in('id', productIds);

        if (prodErr || !productRows || productRows.length === 0) {
          return Response.json({error: 'Could not verify selected products.'}, {status: 400});
        }

        const productMap = new Map(productRows.map((p) => [p.id, p]));
        const lineItems: OrderLineItem[] = [];
        let subtotal = 0;
        let regularTotal = 0;
        let prepaidBonusEligible = false;

        for (const item of itemsInput) {
          const product = productMap.get(item.productId);
          if (!product) continue;
          const qty = Math.max(1, Math.min(20, Math.round(Number(item.quantity || 1))));
          const variants = Array.isArray(product.variants)
            ? (product.variants as unknown as ProductVariant[])
            : [];
          const variant = variants.find((v) => v.id === item.variantId) ?? variants[0];
          const priceDelta = Number(variant?.priceDelta ?? 0);
          const unitPrice = Math.max(1, Number(product.sale_price) + priceDelta);
          const regularUnit = Math.max(unitPrice, Number(product.regular_price) + priceDelta);
          const lineTotal = unitPrice * qty;

          subtotal += lineTotal;
          regularTotal += regularUnit * qty;
          if (product.prepaid_bonus_eligible) {
            prepaidBonusEligible = true;
          }

          lineItems.push({
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            variantLabel: variant?.label ?? 'Standard',
            unitPrice,
            quantity: qty,
            lineTotal,
            imageUrl: product.image_url,
          });
        }

        if (lineItems.length === 0) {
          return Response.json({error: 'No valid products found in order.'}, {status: 400});
        }

        const paymentMethod: PaymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'prepaid';
        const paymentGatewayId: IndianGatewayId =
          paymentMethod === 'cod' ? 'cod' : (body.paymentGatewayId ?? 'razorpay');
        const gatewayMeta = DEFAULT_GATEWAYS.find((g) => g.id === paymentGatewayId);
        const paymentGatewayName =
          gatewayMeta?.name ?? (paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Razorpay');

        // Complimentary 5 Mukhi Nepali Rudraksha on eligible prepaid orders
        if (paymentMethod === 'prepaid' && prepaidBonusEligible) {
          lineItems.push({
            productId: 'gift-five-mukhi',
            productName: 'Complimentary 5 Mukhi Nepali Rudraksha (Prepaid Blessing)',
            sku: 'GIFT-RUD-005',
            variantLabel: 'Free Sanctum Gift',
            unitPrice: 0,
            quantity: 1,
            lineTotal: 0,
            imageUrl: '/images/product_five_mukhi_rudraksha_1796471960860.jpg',
            isFreeGift: true,
          });
        }

        let shippingFee = paymentMethod === 'cod' ? 99 : 0;
        let couponDiscount = 0;
        const cleanCoupon = String(body.couponCode ?? '').trim().toUpperCase();
        if (cleanCoupon) {
          const {data: couponRow} = await supabaseAdmin
            .from('coupons')
            .select('*')
            .eq('code', cleanCoupon)
            .eq('active', true)
            .maybeSingle();
          const notExpired =
            !couponRow?.expires_at || new Date(couponRow.expires_at).getTime() > Date.now();
          const withinLimit =
            !couponRow?.max_uses || couponRow.used_count < couponRow.max_uses;
          if (
            couponRow &&
            notExpired &&
            withinLimit &&
            subtotal >= Number(couponRow.min_order_amount)
          ) {
            couponDiscount =
              couponRow.discount_type === 'percent'
                ? Math.round((subtotal * Number(couponRow.discount_value)) / 100)
                : Math.min(subtotal, Number(couponRow.discount_value));
            if (couponRow.free_shipping) shippingFee = 0;
            await supabaseAdmin
              .from('coupons')
              .update({used_count: couponRow.used_count + 1})
              .eq('id', couponRow.id);
          }
        }
        const savings = Math.max(0, regularTotal - subtotal) + couponDiscount;
        const totalAmount = Math.max(0, subtotal - couponDiscount) + shippingFee;
        const orderNumber = `PCS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
        const paymentRef =
          paymentMethod === 'cod'
            ? `COD-${Date.now().toString(36).toUpperCase()}`
            : `PAY-${Date.now().toString(36).toUpperCase()}`;

        const {data: inserted, error: insertErr} = await supabaseAdmin
          .from('orders')
          .insert({
            order_number: orderNumber,
            user_id: userId,
            customer_name: customerName.slice(0, 150),
            phone: phoneCheck.normalized.slice(0, 30),
            email: email.slice(0, 150),
            address: address.slice(0, 500),
            city: city.slice(0, 100),
            state: state.slice(0, 100),
            pin_code: pinCode.slice(0, 10),
            gotra_note: String(body.gotraNote ?? '').trim().slice(0, 250),
            payment_method: paymentMethod,
            payment_gateway_id: paymentGatewayId,
            payment_gateway_name: paymentGatewayName,
            payment_ref: paymentRef,
            display_currency: body.displayCurrency ?? 'INR',
            items: lineItems as unknown as never,
            subtotal,
            savings,
            shipping_fee: shippingFee,
            total_amount: totalAmount,
            status: 'processing',
          })
          .select('*')
          .single();

        if (insertErr || !inserted) {
          return Response.json({error: 'Failed to place order. Please try again.'}, {status: 500});
        }

        // Decrement stock best-effort
        for (const item of lineItems) {
          if (item.isFreeGift) continue;
          const product = productMap.get(item.productId);
          if (product) {
            const nextStock = Math.max(0, product.stock - item.quantity);
            await supabaseAdmin.from('products').update({stock: nextStock}).eq('id', product.id);
          }
        }

        return Response.json({order: mapOrderRow(inserted)}, {status: 201});
      },
    },
  },
});