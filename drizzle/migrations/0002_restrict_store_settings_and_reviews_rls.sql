DROP POLICY IF EXISTS "Anyone can view store settings" ON public.store_settings;
REVOKE SELECT ON public.store_settings FROM anon;

DROP POLICY IF EXISTS "Anyone can view reviews" ON public.product_reviews;
REVOKE SELECT ON public.product_reviews FROM anon;

CREATE POLICY "Users can view their own reviews"
ON public.product_reviews
FOR SELECT
TO authenticated
USING (user_id = auth.uid());