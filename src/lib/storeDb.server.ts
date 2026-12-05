import {createClient} from '@supabase/supabase-js';
import type {Database} from '@/integrations/supabase/types';
import {DEFAULT_SETTINGS} from '@/lib/storeDefaults';
import type {
  Order,
  OrderLineItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  ProductStatus,
  ProductVariant,
  ShipmentInfo,
  StoreSettings,
  CurrencyCode,
  IndianGatewayId,
} from '@/lib/storeTypes';

export function createPublicSupabaseClient() {
  const url = process.env['SUPABASE_URL']!;
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  return createClient<Database>(url, key, {
    auth: {persistSession: false},
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) {
          h.delete('Authorization');
        }
        h.set('apikey', key);
        return fetch(input, {...init, headers: h});
      },
    },
  });
}

type ProductRow = Database['public']['Tables']['products']['Row'];
type ReviewRow = Database['public']['Tables']['product_reviews']['Row'];
type PublicReviewRow = Pick<
  ReviewRow,
  'id' | 'product_id' | 'customer_name' | 'rating' | 'title' | 'comment' | 'verified_devotee' | 'created_at'
>;
type OrderRow = Database['public']['Tables']['orders']['Row'];

export function mapReviewRow(row: PublicReviewRow): ProductReview {
  return {
    id: row.id,
    productId: row.product_id,
    customerName: row.customer_name,
    rating: row.rating,
    title: row.title,
    comment: row.comment,
    verifiedDevotee: row.verified_devotee,
    createdAt: row.created_at,
  };
}

export function mapProductRow(row: ProductRow, reviews: ProductReview[] = []): Product {
  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : 4.9;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    sku: row.sku,
    category: row.category,
    regularPrice: Number(row.regular_price),
    salePrice: Number(row.sale_price),
    stock: row.stock,
    origin: row.origin,
    weightOrSize: row.weight_or_size,
    badge: row.badge,
    shortDescription: row.short_description,
    description: row.description,
    ritualNote: row.ritual_note,
    imageUrl: row.image_url,
    galleryUrls: Array.isArray(row.gallery_urls)
      ? (row.gallery_urls as string[])
      : row.image_url
        ? [row.image_url]
        : [],
    variants: Array.isArray(row.variants) ? (row.variants as unknown as ProductVariant[]) : [],
    prepaidBonusEligible: row.prepaid_bonus_eligible,
    featured: row.featured,
    countdownEnabled: row.countdown_enabled,
    countdownLabel: row.countdown_label,
    countdownEndsAt: row.countdown_ends_at,
    status: (row.status === 'draft' ? 'draft' : 'published') as ProductStatus,
    rating: avgRating,
    reviewCount: reviews.length,
    reviews,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOrderRow(row: OrderRow): Order {
  const order: Order = {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    city: row.city,
    state: row.state,
    pinCode: row.pin_code,
    gotraNote: row.gotra_note,
    paymentMethod: (row.payment_method === 'cod' ? 'cod' : 'prepaid') as PaymentMethod,
    paymentGatewayId: row.payment_gateway_id as IndianGatewayId,
    paymentGatewayName: row.payment_gateway_name,
    paymentRef: row.payment_ref,
    displayCurrency: (row.display_currency || 'INR') as CurrencyCode,
    items: Array.isArray(row.items) ? (row.items as unknown as OrderLineItem[]) : [],
    subtotal: Number(row.subtotal),
    savings: Number(row.savings),
    shippingFee: Number(row.shipping_fee),
    totalAmount: Number(row.total_amount),
    status: (row.status || 'processing') as OrderStatus,
    createdAt: row.created_at,
  };
  if (row.shipment && typeof row.shipment === 'object') {
    order.shipment = row.shipment as unknown as ShipmentInfo;
  }
  return order;
}

export function mergeStoreSettings(
  row?: Database['public']['Tables']['store_settings']['Row'] | null,
): StoreSettings {
  if (!row) return DEFAULT_SETTINGS;
  const saved = (row.settings_json && typeof row.settings_json === 'object'
    ? row.settings_json
    : {}) as Partial<StoreSettings>;

  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    storeName: row.store_name || saved.storeName || DEFAULT_SETTINGS.storeName || 'Petals Crystal Store',
    brandLogoUrl: row.brand_logo_url ?? saved.brandLogoUrl ?? '',
    reviewsEnabled: row.reviews_enabled ?? saved.reviewsEnabled ?? true,
    currency: {
      ...DEFAULT_SETTINGS.currency,
      ...(saved.currency ?? {}),
      rates: {
        ...DEFAULT_SETTINGS.currency.rates,
        ...(saved.currency?.rates ?? {}),
      },
    },
    gateways:
      Array.isArray(saved.gateways) && saved.gateways.length > 0
        ? saved.gateways
        : DEFAULT_SETTINGS.gateways,
    shiprocket: {
      ...DEFAULT_SETTINGS.shiprocket,
      ...(saved.shiprocket ?? {}),
    },
    email: {
      ...DEFAULT_SETTINGS.email,
      ...(saved.email ?? {}),
    },
    auth: {
      ...DEFAULT_SETTINGS.auth,
      ...(saved.auth ?? {}),
    },
    homepage: {
      ...DEFAULT_SETTINGS.homepage,
      ...(saved.homepage ?? {}),
      categories:
        Array.isArray(saved.homepage?.categories) && saved.homepage.categories.length > 0
          ? saved.homepage.categories
          : DEFAULT_SETTINGS.homepage.categories,
    },
    menu:
      Array.isArray(saved.menu) && saved.menu.length > 0
        ? saved.menu
        : DEFAULT_SETTINGS.menu,
  };
}