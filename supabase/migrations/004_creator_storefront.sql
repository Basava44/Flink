-- ==============================================
-- MIGRATION: Creator Storefront (Phase 2)
-- ==============================================
-- Products, collections, storefront settings, click/view tracking and the
-- product-images storage bucket. Idempotent - safe to re-run.
-- Requires schema.sql (users, flink_profiles, update_updated_at).
-- ==============================================

BEGIN;

-- 1. TABLES
-- ==============================================

CREATE TABLE IF NOT EXISTS public.storefront_settings (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT NOT NULL DEFAULT 'Store' CHECK (char_length(btrim(title)) BETWEEN 1 AND 40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Destination URLs must be absolute http(s) with a real hostname and no
-- user-info (`https://user@host`), so they can never become javascript:,
-- data: or credential-smuggling redirects.
CREATE TABLE IF NOT EXISTS public.products (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 1000),
  image_path TEXT CHECK (image_path IS NULL OR image_path LIKE user_id::text || '/%'),
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(12, 2) CHECK (original_price IS NULL OR original_price > price),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD', 'EUR', 'GBP')),
  category TEXT CHECK (category IS NULL OR char_length(btrim(category)) BETWEEN 1 AND 40),
  product_url TEXT CHECK (
    product_url IS NULL OR (
      char_length(product_url) <= 2048
      AND product_url ~* '^https?://[a-z0-9.-]+\.[a-z]{2,}(:[0-9]{1,5})?([/?#][^[:space:]]*)?$'
    )
  ),
  affiliate_url TEXT CHECK (
    affiliate_url IS NULL OR (
      char_length(affiliate_url) <= 2048
      AND affiliate_url ~* '^https?://[a-z0-9.-]+\.[a-z]{2,}(:[0-9]{1,5})?([/?#][^[:space:]]*)?$'
    )
  ),
  product_type TEXT NOT NULL DEFAULT 'regular' CHECK (product_type IN ('regular', 'affiliate')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Each type must have the URL it redirects to
  CONSTRAINT products_destination_present CHECK (
    (product_type = 'regular' AND product_url IS NOT NULL)
    OR (product_type = 'affiliate' AND affiliate_url IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS public.product_collections (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 300),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Products are reusable across collections
CREATE TABLE IF NOT EXISTS public.collection_products (
  collection_id BIGINT NOT NULL REFERENCES public.product_collections(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection_id, product_id)
);

-- Events are written only by the SECURITY DEFINER functions below
CREATE TABLE IF NOT EXISTS public.storefront_views (
  id BIGSERIAL PRIMARY KEY,
  profile_id INTEGER NOT NULL REFERENCES public.flink_profiles(id) ON DELETE CASCADE,
  visitor_id TEXT,          -- anonymous hash, no PII
  referrer TEXT,            -- hostname only
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_clicks (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  profile_id INTEGER NOT NULL REFERENCES public.flink_profiles(id) ON DELETE CASCADE,
  collection_id BIGINT REFERENCES public.product_collections(id) ON DELETE SET NULL,
  visitor_id TEXT,          -- anonymous hash, no PII
  referrer TEXT,            -- hostname only
  destination_type TEXT NOT NULL CHECK (destination_type IN ('regular', 'affiliate')),
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. INDEXES
-- ==============================================

CREATE INDEX IF NOT EXISTS idx_products_user_order ON public.products(user_id, display_order);
CREATE INDEX IF NOT EXISTS idx_products_user_published ON public.products(user_id) WHERE is_published;
CREATE INDEX IF NOT EXISTS idx_product_collections_user_order ON public.product_collections(user_id, display_order);
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_collections_user_name
  ON public.product_collections(user_id, LOWER(btrim(name)));
CREATE INDEX IF NOT EXISTS idx_collection_products_product ON public.collection_products(product_id);
CREATE INDEX IF NOT EXISTS idx_storefront_views_profile ON public.storefront_views(profile_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_storefront_views_visitor ON public.storefront_views(visitor_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_clicks_profile ON public.product_clicks(profile_id, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_clicks_product ON public.product_clicks(product_id, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_clicks_visitor ON public.product_clicks(visitor_id, clicked_at DESC);

-- 3. UPDATED_AT TRIGGERS
-- ==============================================

DROP TRIGGER IF EXISTS storefront_settings_updated_at ON public.storefront_settings;
CREATE TRIGGER storefront_settings_updated_at
  BEFORE UPDATE ON public.storefront_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS products_updated_at ON public.products;
CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS product_collections_updated_at ON public.product_collections;
CREATE TRIGGER product_collections_updated_at
  BEFORE UPDATE ON public.product_collections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 4. ROW LEVEL SECURITY
-- ==============================================

-- True when a creator's storefront may be shown to the public: the profile is
-- public and the store is switched on. SECURITY DEFINER so policies can call it
-- without recursing through other tables' RLS.
CREATE OR REPLACE FUNCTION public.storefront_is_public(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.flink_profiles fp
    JOIN public.storefront_settings ss ON ss.user_id = fp.user_id
    WHERE fp.user_id = p_user_id
      AND fp.is_private = FALSE
      AND ss.is_enabled = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.storefront_is_public(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.storefront_is_public(UUID) TO anon, authenticated;

ALTER TABLE public.storefront_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storefront_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_clicks ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'storefront_settings', 'products', 'product_collections',
        'collection_products', 'storefront_views', 'product_clicks'
      )
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END;
$$;

-- STOREFRONT_SETTINGS
CREATE POLICY "Owner can read own storefront settings" ON public.storefront_settings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Anyone can read enabled public storefronts" ON public.storefront_settings
  FOR SELECT USING (public.storefront_is_public(user_id));
CREATE POLICY "Owner can create own storefront settings" ON public.storefront_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner can update own storefront settings" ON public.storefront_settings
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- PRODUCTS
CREATE POLICY "Owner can read own products" ON public.products
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Anyone can read published products of public storefronts" ON public.products
  FOR SELECT USING (is_published AND public.storefront_is_public(user_id));
CREATE POLICY "Owner can create own products" ON public.products
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner can update own products" ON public.products
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner can delete own products" ON public.products
  FOR DELETE USING (auth.uid() = user_id);

-- PRODUCT_COLLECTIONS
CREATE POLICY "Owner can read own collections" ON public.product_collections
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Anyone can read published collections of public storefronts" ON public.product_collections
  FOR SELECT USING (is_published AND public.storefront_is_public(user_id));
CREATE POLICY "Owner can create own collections" ON public.product_collections
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner can update own collections" ON public.product_collections
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner can delete own collections" ON public.product_collections
  FOR DELETE USING (auth.uid() = user_id);

-- COLLECTION_PRODUCTS: both sides of the link must belong to the caller
CREATE POLICY "Owner can read own collection items" ON public.collection_products
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.product_collections c
            WHERE c.id = collection_products.collection_id AND c.user_id = auth.uid())
  );
CREATE POLICY "Anyone can read published collection items" ON public.collection_products
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.product_collections c
            WHERE c.id = collection_products.collection_id
              AND c.is_published
              AND public.storefront_is_public(c.user_id))
    AND EXISTS (SELECT 1 FROM public.products p
                WHERE p.id = collection_products.product_id AND p.is_published)
  );
CREATE POLICY "Owner can add own products to own collections" ON public.collection_products
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.product_collections c
            WHERE c.id = collection_products.collection_id AND c.user_id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.products p
                WHERE p.id = collection_products.product_id AND p.user_id = auth.uid())
  );
CREATE POLICY "Owner can reorder own collection items" ON public.collection_products
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.product_collections c
            WHERE c.id = collection_products.collection_id AND c.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.product_collections c
            WHERE c.id = collection_products.collection_id AND c.user_id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.products p
                WHERE p.id = collection_products.product_id AND p.user_id = auth.uid())
  );
CREATE POLICY "Owner can remove own collection items" ON public.collection_products
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.product_collections c
            WHERE c.id = collection_products.collection_id AND c.user_id = auth.uid())
  );

-- EVENTS: owner read-only. No INSERT/UPDATE/DELETE policies - writes go through
-- record_storefront_view / record_product_click, which validate and rate limit.
CREATE POLICY "Owner can read own storefront views" ON public.storefront_views
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.flink_profiles fp
            WHERE fp.id = storefront_views.profile_id AND fp.user_id = auth.uid())
  );
CREATE POLICY "Owner can read own product clicks" ON public.product_clicks
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.flink_profiles fp
            WHERE fp.id = product_clicks.profile_id AND fp.user_id = auth.uid())
  );

REVOKE INSERT, UPDATE, DELETE ON public.storefront_views FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.product_clicks FROM anon, authenticated;

-- 5. TRACKING FUNCTIONS
-- ==============================================
-- Callable by anonymous visitors. They never trust the caller for anything but
-- ids: visibility, destination and attribution are all resolved server-side.

CREATE OR REPLACE FUNCTION public.clean_referrer_host(p_referrer TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN LOWER(p_referrer) ~ '^[a-z0-9.-]{1,253}$' THEN LOWER(p_referrer)
  END;
$$;

CREATE OR REPLACE FUNCTION public.record_storefront_view(
  p_profile_id INTEGER,
  p_visitor_id TEXT,
  p_referrer TEXT DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_visitor TEXT := CASE WHEN p_visitor_id ~ '^[A-Za-z0-9_-]{4,64}$' THEN p_visitor_id END;
BEGIN
  -- Without a visitor id there is nothing to dedupe or rate limit on
  IF v_visitor IS NULL THEN RETURN; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.flink_profiles fp
    WHERE fp.id = p_profile_id AND public.storefront_is_public(fp.user_id)
  ) THEN
    RETURN;
  END IF;

  -- One view per visitor per storefront every 30 minutes
  IF EXISTS (
    SELECT 1 FROM public.storefront_views
    WHERE visitor_id = v_visitor AND profile_id = p_profile_id
      AND viewed_at > NOW() - INTERVAL '30 minutes'
  ) THEN
    RETURN;
  END IF;

  -- At most 60 recorded views per visitor per minute across all storefronts
  IF (SELECT COUNT(*) FROM public.storefront_views
      WHERE visitor_id = v_visitor AND viewed_at > NOW() - INTERVAL '1 minute') >= 60 THEN
    RETURN;
  END IF;

  INSERT INTO public.storefront_views (profile_id, visitor_id, referrer)
  VALUES (p_profile_id, v_visitor, public.clean_referrer_host(p_referrer));
END;
$$;

REVOKE ALL ON FUNCTION public.record_storefront_view(INTEGER, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_storefront_view(INTEGER, TEXT, TEXT) TO anon, authenticated;

-- Returns the redirect destination for a published product (no rows when the
-- product is unknown, unpublished or its storefront is hidden) and records the
-- click unless it is a duplicate or the visitor is over the rate limit.
-- The destination is read from the products table only, never from the caller.
CREATE OR REPLACE FUNCTION public.record_product_click(
  p_product_id BIGINT,
  p_collection_id BIGINT DEFAULT NULL,
  p_visitor_id TEXT DEFAULT NULL,
  p_referrer TEXT DEFAULT NULL
)
RETURNS TABLE (redirect_url TEXT, link_type TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product public.products%ROWTYPE;
  v_profile_id INTEGER;
  v_collection_id BIGINT;
  v_type TEXT;
  v_url TEXT;
  v_visitor TEXT := CASE WHEN p_visitor_id ~ '^[A-Za-z0-9_-]{4,64}$' THEN p_visitor_id END;
BEGIN
  SELECT p.* INTO v_product
  FROM public.products p
  WHERE p.id = p_product_id
    AND p.is_published
    AND public.storefront_is_public(p.user_id);

  IF NOT FOUND THEN RETURN; END IF;

  SELECT fp.id INTO v_profile_id FROM public.flink_profiles fp WHERE fp.user_id = v_product.user_id;

  IF v_product.product_type = 'affiliate' THEN
    v_type := 'affiliate';
    v_url := v_product.affiliate_url;
  ELSE
    v_type := 'regular';
    v_url := v_product.product_url;
  END IF;

  -- Only attribute to a published collection that actually contains the product
  IF p_collection_id IS NOT NULL THEN
    SELECT cp.collection_id INTO v_collection_id
    FROM public.collection_products cp
    JOIN public.product_collections c ON c.id = cp.collection_id
    WHERE cp.collection_id = p_collection_id
      AND cp.product_id = p_product_id
      AND c.is_published;
  END IF;

  IF v_visitor IS NOT NULL
    -- Duplicate protection: same visitor + product within 30 seconds counts once
    AND NOT EXISTS (
      SELECT 1 FROM public.product_clicks
      WHERE visitor_id = v_visitor AND product_id = p_product_id
        AND clicked_at > NOW() - INTERVAL '30 seconds'
    )
    -- Rate limit: at most 30 recorded clicks per visitor per minute
    AND (SELECT COUNT(*) FROM public.product_clicks
         WHERE visitor_id = v_visitor AND clicked_at > NOW() - INTERVAL '1 minute') < 30
  THEN
    INSERT INTO public.product_clicks (
      product_id, profile_id, collection_id, visitor_id, referrer, destination_type
    ) VALUES (
      p_product_id, v_profile_id, v_collection_id, v_visitor,
      public.clean_referrer_host(p_referrer), v_type
    );
  END IF;

  RETURN QUERY SELECT v_url, v_type;
END;
$$;

REVOKE ALL ON FUNCTION public.record_product_click(BIGINT, BIGINT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_product_click(BIGINT, BIGINT, TEXT, TEXT) TO anon, authenticated;

-- 6. ANALYTICS
-- ==============================================
-- SECURITY INVOKER: RLS on the event tables already limits rows to the caller's
-- own profile, and the explicit auth.uid() filter keeps the query tight.

CREATE OR REPLACE FUNCTION public.get_storefront_analytics(
  p_start TIMESTAMPTZ,
  p_end TIMESTAMPTZ,
  p_tz TEXT DEFAULT 'Asia/Kolkata'
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH me AS (
    SELECT id FROM public.flink_profiles WHERE user_id = auth.uid()
  ),
  v AS (
    SELECT visitor_id, (viewed_at AT TIME ZONE p_tz)::date AS day
    FROM public.storefront_views
    WHERE profile_id = (SELECT id FROM me) AND viewed_at >= p_start AND viewed_at < p_end
  ),
  c AS (
    SELECT product_id, collection_id, visitor_id, (clicked_at AT TIME ZONE p_tz)::date AS day
    FROM public.product_clicks
    WHERE profile_id = (SELECT id FROM me) AND clicked_at >= p_start AND clicked_at < p_end
  ),
  daily AS (
    SELECT COALESCE(dv.day, dc.day) AS day, COALESCE(dv.n, 0) AS views, COALESCE(dc.n, 0) AS clicks
    FROM (SELECT day, COUNT(*) AS n FROM v GROUP BY day) dv
    FULL OUTER JOIN (SELECT day, COUNT(*) AS n FROM c GROUP BY day) dc ON dc.day = dv.day
  )
  SELECT jsonb_build_object(
    'total_views', (SELECT COUNT(*) FROM v),
    'unique_visitors', (SELECT COUNT(DISTINCT visitor_id) FROM v),
    'total_clicks', (SELECT COUNT(*) FROM c),
    'unique_clickers', (SELECT COUNT(DISTINCT visitor_id) FROM c),
    'products', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('product_id', product_id, 'clicks', n, 'unique_clicks', u) ORDER BY n DESC)
      FROM (SELECT product_id, COUNT(*) AS n, COUNT(DISTINCT visitor_id) AS u FROM c GROUP BY product_id) s
    ), '[]'::jsonb),
    'collections', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('collection_id', collection_id, 'clicks', n, 'unique_clicks', u) ORDER BY n DESC)
      FROM (SELECT collection_id, COUNT(*) AS n, COUNT(DISTINCT visitor_id) AS u
            FROM c WHERE collection_id IS NOT NULL GROUP BY collection_id) s
    ), '[]'::jsonb),
    'daily', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('day', day, 'views', views, 'clicks', clicks) ORDER BY day)
      FROM daily
    ), '[]'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION public.get_storefront_analytics(TIMESTAMPTZ, TIMESTAMPTZ, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_storefront_analytics(TIMESTAMPTZ, TIMESTAMPTZ, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_storefront_analytics(TIMESTAMPTZ, TIMESTAMPTZ, TEXT) TO authenticated;

-- 7. STORAGE: product-images bucket
-- ==============================================
-- Public read (images are shown on public storefronts); writes limited to the
-- owner's `<user_id>/` folder. Size and MIME type are enforced by the bucket.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', TRUE, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Users can list own product images" ON storage.objects;
CREATE POLICY "Users can list own product images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'product-images' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Users can upload own product images" ON storage.objects;
CREATE POLICY "Users can upload own product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));

DROP POLICY IF EXISTS "Users can delete own product images" ON storage.objects;
CREATE POLICY "Users can delete own product images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));

-- 8. RESERVED HANDLES for new routes
-- ==============================================

INSERT INTO public.reserved_handles (handle) VALUES ('store'), ('go')
ON CONFLICT DO NOTHING;

COMMIT;
