import {createServerFn} from '@tanstack/react-start';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from '@/integrations/supabase/types';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {needsAuthenticator} from '@/lib/authOptions';
import {validateOrderPhone} from '@/lib/phoneValidation';
import type {
  CurrencyCode,
  IndianGatewayId,
  OrderLineItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductVariant,
  StoreSettings,
} from '@/lib/storeTypes';
import {slugify} from '@/lib/storeTypes';

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string, assurance: unknown): Promise<void> {
  const {data: isAdmin, error} = await supabase.rpc('has_role', {
    _user_id: userId,
    _role: 'admin',
  });
  if (error || !isAdmin) {
    throw new Error('Admin access required.');
  }
  const {data: {user}, error: userError} = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Please sign in again.');
  if (needsAuthenticator(Boolean(user.factors?.some(f => f.status === 'verified')), assurance)) {
    throw new Error('Verify your authenticator code to access admin data.');
  }
}

export const checkAdminAccess = createServerFn({method: 'GET'})
  .middleware([requireSupabaseAuth])
  .handler(async ({context}) => {
    const {data: isAdmin} = await context.supabase.rpc('has_role', {
      _user_id: context.userId,
      _role: 'admin',
    });
    return {isAdmin: Boolean(isAdmin), userId: context.userId};
  });

export const getAdminDashboardData = createServerFn({method: 'GET'})
  .middleware([requireSupabaseAuth])
  .handler(async ({context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {mapOrderRow, mapProductRow, mergeStoreSettings} = await import('@/lib/storeDb.server');

    const [
      productsRes,
      ordersRes,
      settingsRes,
      profilesRes,
      inquiriesRes,
      notificationsRes,
      couponsRes,
      cmsPagesRes,
    ] = await Promise.all([
      supabaseAdmin.from('products').select('*').order('created_at', {ascending: false}),
      supabaseAdmin.from('orders').select('*').order('created_at', {ascending: false}),
      supabaseAdmin.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      supabaseAdmin.from('profiles').select('*').order('created_at', {ascending: false}),
      supabaseAdmin.from('contact_inquiries').select('*').order('created_at', {ascending: false}),
      supabaseAdmin
        .from('product_notifications')
        .select('*')
        .order('created_at', {ascending: false}),
      supabaseAdmin.from('coupons').select('*').order('created_at', {ascending: false}),
      supabaseAdmin.from('cms_pages').select('*').order('updated_at', {ascending: false}),
    ]);

    return {
      products: (productsRes.data ?? []).map((row) => mapProductRow(row)),
      orders: (ordersRes.data ?? []).map(mapOrderRow),
      settings: mergeStoreSettings(settingsRes.data),
      customers: (profilesRes.data ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        email: p.email,
        phone: p.phone,
        disabled: p.disabled,
        createdAt: p.created_at,
      })),
      inquiries: (inquiriesRes.data ?? []).map((i) => ({
        id: i.id,
        name: i.name,
        email: i.email,
        phone: i.phone,
        subject: i.subject,
        message: i.message,
        emailStatus: i.email_status,
        createdAt: i.created_at,
      })),
      notifications: (notificationsRes.data ?? []).map((n) => ({
        id: n.id,
        email: n.email,
        productId: n.product_id,
        productName: n.product_name,
        type: (n.type === 'new_arrival' ? 'new_arrival' : 'restock') as 'restock' | 'new_arrival',
        createdAt: n.created_at,
      })),
      coupons: (couponsRes.data ?? []).map((c) => ({
        id: c.id,
        code: c.code,
        discountType: c.discount_type as 'percent' | 'fixed',
        discountValue: Number(c.discount_value),
        minOrderAmount: Number(c.min_order_amount),
        maxUses: c.max_uses,
        usedCount: c.used_count,
        freeShipping: c.free_shipping,
        expiresAt: c.expires_at,
        active: c.active,
      })),
      cmsPages: (cmsPagesRes.data ?? []).map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        contentType: p.content_type as 'page' | 'post',
        excerpt: p.excerpt,
        body: p.body,
        published: p.published,
        updatedAt: p.updated_at,
      })),
    };
  });

export const saveAdminProduct = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      name: string;
      sku: string;
      category: string;
      regularPrice: number;
      salePrice: number;
      stock: number;
      origin: string;
      weightOrSize: string;
      badge: string;
      shortDescription: string;
      description: string;
      ritualNote: string;
      imageUrl: string;
      prepaidBonusEligible: boolean;
      featured: boolean;
      status: 'published' | 'draft';
    }) => input,
  )
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {mapProductRow} = await import('@/lib/storeDb.server');

    const id = data.id?.trim() || `prod-${slugify(data.name)}-${Date.now().toString(36)}`;
    const slug = slugify(data.name) || id;

    const payload = {
      id,
      name: data.name.trim(),
      slug,
      sku: data.sku.trim() || `PCS-${Date.now().toString(36).toUpperCase()}`,
      category: data.category.trim() || 'Rudraksha',
      regular_price: Math.max(0, Number(data.regularPrice)),
      sale_price: Math.max(0, Number(data.salePrice)),
      stock: Math.max(0, Math.round(Number(data.stock))),
      origin: data.origin.trim() || 'Himalayan Nepal',
      weight_or_size: data.weightOrSize.trim(),
      badge: data.badge.trim(),
      short_description: data.shortDescription.trim(),
      description: data.description.trim(),
      ritual_note: data.ritualNote.trim(),
      image_url: data.imageUrl.trim() || '/images/product_nirakar_rudraksha_1796471959626.jpg',
      gallery_urls: [data.imageUrl.trim() || '/images/product_nirakar_rudraksha_1796471959626.jpg'],
      prepaid_bonus_eligible: Boolean(data.prepaidBonusEligible),
      featured: Boolean(data.featured),
      status: data.status === 'draft' ? 'draft' : 'published',
      updated_at: new Date().toISOString(),
    };

    const {data: saved, error} = await supabaseAdmin
      .from('products')
      .upsert(payload, {onConflict: 'id'})
      .select('*')
      .single();

    if (error || !saved) {
      throw new Error(error?.message || 'Could not save product');
    }
    return {product: mapProductRow(saved) as Product};
  });

export const deleteAdminProduct = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {id: string}) => input)
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {error} = await supabaseAdmin.from('products').delete().eq('id', data.id);
    if (error) throw new Error(error.message);
    return {ok: true};
  });

export const toggleAdminCustomerDisabled = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {id: string; disabled: boolean}) => input)
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {error} = await supabaseAdmin
      .from('profiles')
      .update({disabled: data.disabled, updated_at: new Date().toISOString()})
      .eq('id', data.id);
    if (error) throw new Error(error.message);
    return {ok: true};
  });

export const createManualAdminOrder = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      customerName: string;
      phone: string;
      email: string;
      address: string;
      city: string;
      state: string;
      pinCode: string;
      paymentMethod: PaymentMethod;
      paymentGatewayId: IndianGatewayId;
      displayCurrency: CurrencyCode;
      productId: string;
      quantity: number;
      gotraNote?: string;
    }) => input,
  )
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const phoneCheck = validateOrderPhone(data.phone);
    if (!phoneCheck.valid) {
      throw new Error(phoneCheck.error || 'Invalid phone number.');
    }
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {mapOrderRow} = await import('@/lib/storeDb.server');

    const {data: product, error: prodErr} = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', data.productId)
      .single();
    if (prodErr || !product) throw new Error('Selected product not found.');

    const qty = Math.max(1, Math.min(20, Math.round(Number(data.quantity || 1))));
    const variants = Array.isArray(product.variants)
      ? (product.variants as unknown as ProductVariant[])
      : [];
    const unitPrice = Number(product.sale_price);
    const lineTotal = unitPrice * qty;
    const shippingFee = data.paymentMethod === 'cod' ? 99 : 0;
    const items: OrderLineItem[] = [
      {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        variantLabel: variants[0]?.label ?? 'Standard',
        unitPrice,
        quantity: qty,
        lineTotal,
        imageUrl: product.image_url,
      },
    ];
    const orderNumber = `PCS-MAN-${Math.floor(100000 + Math.random() * 900000)}`;
    const {data: inserted, error} = await supabaseAdmin
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_name: data.customerName.trim(),
        phone: phoneCheck.normalized,
        email: data.email.trim().toLowerCase(),
        address: data.address.trim(),
        city: data.city.trim(),
        state: data.state.trim(),
        pin_code: data.pinCode.trim(),
        gotra_note: (data.gotraNote ?? '').trim(),
        payment_method: data.paymentMethod,
        payment_gateway_id: data.paymentGatewayId,
        payment_gateway_name: data.paymentMethod === 'cod' ? 'Cash on Delivery (Manual)' : 'Manual Booking',
        payment_ref: `MANUAL-${Date.now().toString(36).toUpperCase()}`,
        display_currency: data.displayCurrency,
        items: items as unknown as never,
        subtotal: lineTotal,
        savings: Math.max(0, (Number(product.regular_price) - unitPrice) * qty),
        shipping_fee: shippingFee,
        total_amount: lineTotal + shippingFee,
        status: 'processing',
      })
      .select('*')
      .single();
    if (error || !inserted) throw new Error(error?.message || 'Could not create manual order.');
    return {order: mapOrderRow(inserted)};
  });

export const saveAdminCoupon = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      code: string;
      discountType: 'percent' | 'fixed';
      discountValue: number;
      minOrderAmount: number;
      maxUses?: number | null;
      freeShipping: boolean;
      active: boolean;
    }) => input,
  )
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const code = data.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3) throw new Error('Coupon code must be at least 3 characters.');
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {error} = await supabaseAdmin.from('coupons').upsert(
      {
        code,
        discount_type: data.discountType,
        discount_value: Math.max(0, Number(data.discountValue)),
        min_order_amount: Math.max(0, Number(data.minOrderAmount)),
        max_uses: data.maxUses ?? null,
        free_shipping: Boolean(data.freeShipping),
        active: Boolean(data.active),
      },
      {onConflict: 'code'},
    );
    if (error) throw new Error(error.message);
    return {ok: true};
  });

export const deleteAdminCoupon = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {id: string}) => input)
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {error} = await supabaseAdmin.from('coupons').delete().eq('id', data.id);
    if (error) throw new Error(error.message);
    return {ok: true};
  });

export const saveAdminCmsPage = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      title: string;
      slug?: string;
      contentType: 'page' | 'post';
      excerpt: string;
      body: string;
      published: boolean;
    }) => input,
  )
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const slug = slugify(data.slug?.trim() || data.title);
    if (!slug) throw new Error('Title is required.');
    const payload = {
      title: data.title.trim(),
      slug,
      content_type: data.contentType,
      excerpt: data.excerpt.trim(),
      body: data.body.trim(),
      published: Boolean(data.published),
      updated_at: new Date().toISOString(),
    };
    const {error} = data.id
      ? await supabaseAdmin.from('cms_pages').update(payload).eq('id', data.id)
      : await supabaseAdmin.from('cms_pages').insert(payload);
    if (error) throw new Error(error.message);
    return {ok: true};
  });

export const deleteAdminCmsPage = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {id: string}) => input)
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {error} = await supabaseAdmin.from('cms_pages').delete().eq('id', data.id);
    if (error) throw new Error(error.message);
    return {ok: true};
  });

export const updateAdminOrderStatus = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {id: string; status: OrderStatus}) => input)
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {mapOrderRow} = await import('@/lib/storeDb.server');
    const {data: updated, error} = await supabaseAdmin
      .from('orders')
      .update({status: data.status})
      .eq('id', data.id)
      .select('*')
      .single();
    if (error || !updated) throw new Error(error?.message || 'Could not update order');
    return {order: mapOrderRow(updated)};
  });

export const saveAdminSettings = createServerFn({method: 'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {settings: StoreSettings}) => input)
  .handler(async ({data, context}) => {
    await assertAdmin(context.supabase, context.userId, context.claims['aal']);
    const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
    const {error} = await supabaseAdmin.from('store_settings').upsert(
      {
        id: 1,
        store_name: data.settings.storeName ?? 'Petals Crystal Store',
        brand_logo_url: data.settings.brandLogoUrl ?? '',
        reviews_enabled: data.settings.reviewsEnabled ?? true,
        settings_json: data.settings as unknown as never,
        updated_at: new Date().toISOString(),
      },
      {onConflict: 'id'},
    );
    if (error) throw new Error(error.message);
    return {ok: true};
  });