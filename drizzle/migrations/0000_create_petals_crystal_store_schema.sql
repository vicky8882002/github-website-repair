CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  disabled BOOLEAN NOT NULL DEFAULT false,
  original_user_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all profiles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  store_name TEXT NOT NULL DEFAULT 'Petals Crystal Store',
  brand_logo_url TEXT NOT NULL DEFAULT '',
  reviews_enabled BOOLEAN NOT NULL DEFAULT true,
  settings_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.store_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.store_settings TO authenticated;
GRANT ALL ON public.store_settings TO service_role;

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view store settings"
ON public.store_settings
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Admins can manage store settings"
ON public.store_settings
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Rudraksha',
  regular_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 10,
  origin TEXT NOT NULL DEFAULT 'Himalayan Nepal',
  weight_or_size TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  short_description TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  ritual_note TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  prepaid_bonus_eligible BOOLEAN NOT NULL DEFAULT true,
  featured BOOLEAN NOT NULL DEFAULT false,
  countdown_enabled BOOLEAN NOT NULL DEFAULT false,
  countdown_label TEXT NOT NULL DEFAULT '',
  countdown_ends_at TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published products"
ON public.products
FOR SELECT
TO anon, authenticated
USING (status = 'published');

CREATE POLICY "Admins can view all products"
ON public.products
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage products"
ON public.products
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 5,
  title TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  verified_devotee BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.product_reviews TO anon, authenticated;
GRANT UPDATE, DELETE ON public.product_reviews TO authenticated;
GRANT ALL ON public.product_reviews TO service_role;

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reviews"
ON public.product_reviews
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Anyone can submit a review"
ON public.product_reviews
FOR INSERT
TO anon, authenticated
WITH CHECK (char_length(customer_name) >= 1 AND char_length(comment) >= 3 AND rating >= 1 AND rating <= 5);

CREATE POLICY "Admins can manage reviews"
ON public.product_reviews
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT '',
  pin_code TEXT NOT NULL,
  gotra_note TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'prepaid',
  payment_gateway_id TEXT NOT NULL DEFAULT 'razorpay',
  payment_gateway_name TEXT NOT NULL DEFAULT 'Razorpay',
  payment_ref TEXT NOT NULL DEFAULT '',
  display_currency TEXT NOT NULL DEFAULT 'INR',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  savings NUMERIC(10,2) NOT NULL DEFAULT 0,
  shipping_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  shipment JSONB,
  status TEXT NOT NULL DEFAULT 'processing',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own orders"
ON public.orders
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all orders"
ON public.orders
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'recorded',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT INSERT ON public.contact_inquiries TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_inquiries TO authenticated;
GRANT ALL ON public.contact_inquiries TO service_role;

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit contact inquiry"
ON public.contact_inquiries
FOR INSERT
TO anon, authenticated
WITH CHECK (char_length(name) >= 1 AND char_length(email) >= 3 AND char_length(message) >= 2);

CREATE POLICY "Admins can manage inquiries"
ON public.contact_inquiries
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.product_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  product_id TEXT NOT NULL DEFAULT '',
  product_name TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'restock',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notified_at TIMESTAMPTZ
);

GRANT INSERT ON public.product_notifications TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.product_notifications TO authenticated;
GRANT ALL ON public.product_notifications TO service_role;

ALTER TABLE public.product_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can subscribe to notifications"
ON public.product_notifications
FOR INSERT
TO anon, authenticated
WITH CHECK (char_length(email) >= 3);

CREATE POLICY "Admins can manage notifications"
ON public.product_notifications
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.products (
  id, name, slug, sku, category, regular_price, sale_price, stock, origin, weight_or_size, badge,
  short_description, description, ritual_note, image_url, gallery_urls, variants,
  prepaid_bonus_eligible, featured, countdown_enabled, countdown_label, countdown_ends_at, status
) VALUES
(
  'prod-nirakar-zero-mukhi',
  'Nirakar (Zero) Mukhi Rudraksha — Nepal',
  'nirakar-zero-mukhi-rudraksha',
  'ADV-RUD-000',
  'Rudraksha',
  2879, 1151, 24,
  'Himalayan Nepal',
  '18–22 mm · Natural Bead',
  'Flagship Relic',
  'Rare formless Nirakar (Zero Mukhi) Nepali Rudraksha symbolizing Parabrahman—boundless stillness, clarity, and protection.',
  'Sourced ethically from mature Elaeocarpus ganitrus groves in the high Himalayan foothills of Nepal, the Nirakar (Zero Mukhi) Rudraksha carries an uninterrupted organic surface without deep mukhi clefts. Revered in Sanatani tradition as an emblem of Nirguna Shiva—the formless absolute—it is worn by seekers, meditators, and householders for mental equanimity, steady focus, and spiritual grounding. Every bead is individually X-ray inspected and accompanied by an independent laboratory certificate.',
  'Cleanse gently with Ganga Jal or pure water on a Monday morning, chant "Om Namah Shivaya" 108 times facing East, and wear on a red silk thread or silver/gold-capped chain.',
  '/images/product_nirakar_rudraksha_1796471959626.jpg',
  '["/images/product_nirakar_rudraksha_1796471959626.jpg", "/images/hero_rudraksha_sanctum_1796471959526.jpg"]'::jsonb,
  '[{"id":"var-unenergized","label":"Natural Bead (Red Silk Thread)","priceDelta":0},{"id":"var-energized","label":"Temple Prana-Pratishtha (+Sankalp Puja)","priceDelta":251},{"id":"var-gold-cap","label":"Antique Gold-Capped Pendant","priceDelta":650}]'::jsonb,
  true, true, true, '60% Off + Free 5 Mukhi Ends In', '2026-12-31T23:59:00Z', 'published'
),
(
  'prod-five-mukhi-rudraksha',
  '5 Mukhi Nepali Rudraksha — Siddha Bead',
  'five-mukhi-nepali-rudraksha',
  'ADV-RUD-005',
  'Rudraksha',
  1499, 841, 68,
  'Nepal',
  '16–19 mm · 5 Distinct Faces',
  'Lab Certified',
  'Classic Kalagni Rudra five-faced Nepali Rudraksha strung on hand-knotted crimson silk cord for daily japa and calm.',
  'Representing Lord Kalagni Rudra and the five elements (Pancha Mahabhuta), the 5 Mukhi Nepali Rudraksha is the foundational bead for daily meditation, balanced blood pressure, and peaceful household energy. Hand-selected for deep, well-defined mukhi lines and natural density.',
  'Suitable for men, women, and students. Wear daily or keep on your home altar; avoid wearing while sleeping or bathing with harsh soaps.',
  '/images/product_five_mukhi_rudraksha_1796471960860.jpg',
  '["/images/product_five_mukhi_rudraksha_1796471960860.jpg"]'::jsonb,
  '[{"id":"var-silk-cord","label":"Knotted Crimson Silk Cord","priceDelta":0},{"id":"var-silver-wire","label":"Pure 925 Silver Clasp","priceDelta":450}]'::jsonb,
  false, true, false, '', '', 'published'
),
(
  'prod-chola-brass-ganesha',
  'Chola Heritage Antique Brass Ganesha Idol',
  'chola-heritage-brass-ganesha',
  'ADV-BRS-101',
  'Brass Idols',
  6400, 4850, 9,
  'Kumbakonam, Tamil Nadu',
  '18 cm Height · 2.1 kg Solid Brass',
  'Handcrafted Lost-Wax',
  'Museum-grade solid brass Vighnaharta Ganesha cast using traditional Madhuchista Vidhana lost-wax craftsmanship.',
  'Hand-cast by fourth-generation sthapatis in Kumbakonam, this antique-finished Ganesha idol depicts Chaturbhuja Ganapati seated gracefully on a double-petal lotus pedestal. Finished with hand-burnished temple patina that deepens beautifully over decades of worship.',
  'Wipe dry with a soft cotton cloth after abhishekam. Apply a tiny trace of natural sesame oil twice a year to preserve the antique brass luster.',
  '/images/product_brass_ganesha_1796471961255.jpg',
  '["/images/product_brass_ganesha_1796471961255.jpg"]'::jsonb,
  '[{"id":"var-7inch","label":"7 Inch (2.1 kg) Altar Size","priceDelta":0},{"id":"var-9inch","label":"9 Inch (3.4 kg) Sanctum Size","priceDelta":2400}]'::jsonb,
  true, true, true, 'Foundry Casting Batch Ends In', '2026-12-31T23:59:00Z', 'published'
),
(
  'prod-karungali-malai',
  'Authentic Karungali Malai (108 Beads)',
  'authentic-karungali-malai-108',
  'ADV-MAL-108',
  'Sacred Malas',
  2199, 1299, 41,
  'Southern India',
  '8 mm · 108 + 1 Guru Bead',
  'Unpolished Natural Wood',
  'Genuine black ebony Karungali 108-bead japa mala crafted from dense heartwood without artificial dye or polish.',
  'Carved from naturally aged heartwood of Diospyros ebenum (Karungali), this 108-bead mala is finished with an antique brass meru tassel. Celebrated across Siddha and Agamic traditions for shielding aura clarity, grounding scattered thoughts, and enhancing mantra japa.',
  'Wash briefly with rose water or raw milk before first use, dry thoroughly, and store in a cotton pouch when not worn.',
  '/images/product_karungali_mala_1796471962038.jpg',
  '["/images/product_karungali_mala_1796471962038.jpg"]'::jsonb,
  '[{"id":"var-6mm","label":"6 mm Beads (Lightweight)","priceDelta":-200},{"id":"var-8mm","label":"8 mm Beads (Standard)","priceDelta":0}]'::jsonb,
  true, false, false, '', '', 'published'
),
(
  'prod-sphatik-shivling',
  'Pure Crystal Sphatik Shivling on Brass Yoni',
  'pure-crystal-sphatik-shivling',
  'ADV-SHV-001',
  'Shivlings & Yantras',
  4500, 3190, 14,
  'Himalayan Quartz',
  '3.5 Inch Total Height · 420 g',
  'Natural Quartz',
  'Hand-carved clear Himalayan quartz Sphatik Shivling paired with an engraved antique brass Jaladhari base.',
  'Unlike glass imitations, natural Sphatik (rock crystal) remains cool to the touch and exhibits subtle internal mineral veils under sunlight. Paired with a custom-fitted antique brass yoni base, this sacred centerpiece radiates quiet serenity in any home puja mandir.',
  'Perform daily jal-abhishekam with cool clean water and Bilva leaves. Face the Jaladhari spout toward the North direction.',
  '/images/product_sphatik_shivling_1796471963545.jpg',
  '["/images/product_sphatik_shivling_1796471963545.jpg"]'::jsonb,
  '[{"id":"var-3inch","label":"3.5 Inch + Engraved Brass Base","priceDelta":0},{"id":"var-4inch","label":"4.5 Inch + Engraved Brass Base","priceDelta":1100}]'::jsonb,
  true, false, true, 'Sanctum Quartz Batch Ends In', '2026-12-31T23:59:00Z', 'published'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.product_reviews (product_id, customer_name, rating, title, comment, verified_devotee) VALUES
('prod-nirakar-zero-mukhi', 'Raghavendra Kulkarni', 5, 'Genuine X-Ray Certified Bead', 'The Nirakar bead arrived with the lab certificate and red silk thread. Heavy, authentic Nepali texture, and the complimentary 5 Mukhi bead was a lovely blessing.', true),
('prod-chola-brass-ganesha', 'Meenakshi Iyer', 5, 'Heirloom Temple Patina', 'Superb casting weight and detailing on the lotus pedestal. Looks like an antique museum piece in our puja mandir.', true),
('prod-sphatik-shivling', 'Ananya Sharma', 5, 'Naturally Cool Pure Quartz', 'Crystal clear Sphatik with natural internal veils and a solid brass jaladhari. Packaging was rock solid.', true);
