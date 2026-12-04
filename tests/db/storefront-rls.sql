-- Storefront RLS / authorization tests. Run via tests/db/run.sh.
-- Every check raises on failure; psql runs with ON_ERROR_STOP.

\set alice '''aaaaaaaa-0000-0000-0000-000000000001'''
\set bob   '''bbbbbbbb-0000-0000-0000-000000000002'''

-- Fixtures (superuser)
INSERT INTO auth.users (id, email) VALUES (:alice, 'a@x.test'), (:bob, 'b@x.test');
INSERT INTO public.users (id, name) VALUES (:alice, 'Alice'), (:bob, 'Bob');
INSERT INTO public.flink_profiles (user_id, handle) VALUES (:alice, 'alice'), (:bob, 'bob');

CREATE FUNCTION public.t_ok(cond BOOLEAN, msg TEXT) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF cond IS NOT TRUE THEN RAISE EXCEPTION 'FAIL: %', msg; END IF;
  RAISE NOTICE 'ok - %', msg;
END $$;
-- Runs a statement and passes only if it raises
CREATE FUNCTION public.t_fails(stmt TEXT, msg TEXT) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE stmt;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'ok - % (%)', msg, SQLERRM;
    RETURN;
  END;
  RAISE EXCEPTION 'FAIL: % - statement succeeded', msg;
END $$;
GRANT EXECUTE ON FUNCTION public.t_ok(BOOLEAN, TEXT), public.t_fails(TEXT, TEXT) TO anon, authenticated;

-- ---------- Alice creates an unpublished product ----------
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :alice, FALSE);

INSERT INTO public.products (id, user_id, name, price, product_url)
VALUES (1, :alice, 'Desk lamp', 999, 'https://shop.example.com/lamp');
INSERT INTO public.products (id, user_id, name, price, original_price, product_type, affiliate_url, is_published)
VALUES (2, :alice, 'Headphones', 4999, 6999, 'affiliate', 'https://amzn.example.in/dp/B0?tag=alice-21', TRUE);
INSERT INTO public.storefront_settings (user_id) VALUES (:alice);
-- Keep generated ids clear of the explicit fixture ids so failures are real check failures
SELECT setval('public.products_id_seq', 1000), setval('public.product_collections_id_seq', 1000);

-- Validation enforced by the database
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_url) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', 1, 'javascript:alert(1)')$$, 'javascript: URL rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_url) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', 1, 'https://user@evil.example.com')$$, 'user-info URL rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_url) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', 1, 'ftp://files.example.com')$$, 'non-http URL rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_url) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', -1, 'https://a.example.com')$$, 'negative price rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, original_price, product_url) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', 10, 5, 'https://a.example.com')$$, 'original price below price rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_type, product_url) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', 1, 'affiliate', 'https://a.example.com')$$, 'affiliate product without affiliate URL rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_url, currency) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', 1, 'https://a.example.com', 'BTC')$$, 'unknown currency rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_url, image_path) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'x', 1, 'https://a.example.com', 'bbbbbbbb-0000-0000-0000-000000000002/p.webp')$$, 'image path outside own folder rejected');
SELECT t_fails($$INSERT INTO products (user_id, name, price, product_url) VALUES ('bbbbbbbb-0000-0000-0000-000000000002', 'x', 1, 'https://a.example.com')$$, 'cannot create product for another user');

INSERT INTO public.product_collections (id, user_id, name, is_published) VALUES (10, :alice, 'Desk setup', FALSE);
INSERT INTO public.collection_products (collection_id, product_id) VALUES (10, 1), (10, 2);
SELECT t_fails($$INSERT INTO product_collections (user_id, name) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', ' desk SETUP')$$, 'duplicate collection name rejected');

-- ---------- Anonymous visitor: store disabled ----------
RESET ROLE;
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', FALSE);
SELECT t_ok((SELECT COUNT(*) FROM products) = 0, 'anon sees no products while store is disabled');
SELECT t_ok((SELECT COUNT(*) FROM record_product_click(2, NULL, 'visitor_1')) = 0, 'no redirect while store is disabled');

-- ---------- Alice enables store ----------
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :alice, FALSE);
UPDATE public.storefront_settings SET is_enabled = TRUE WHERE user_id = :alice;

RESET ROLE;
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', FALSE);
SELECT t_ok((SELECT array_agg(id ORDER BY id) FROM products) = ARRAY[2::BIGINT], 'anon sees only the published product');
SELECT t_ok((SELECT COUNT(*) FROM product_collections) = 0, 'anon cannot see unpublished collection');
SELECT t_ok((SELECT COUNT(*) FROM collection_products) = 0, 'anon cannot see items of unpublished collection');
SELECT t_ok((SELECT COUNT(*) FROM storefront_settings) = 1, 'anon can read enabled storefront settings');

-- Click tracking + redirect
SELECT t_ok((SELECT redirect_url FROM record_product_click(2, NULL, 'visitor_1', 'l.instagram.com'))
  = 'https://amzn.example.in/dp/B0?tag=alice-21', 'affiliate product redirects to affiliate URL');
SELECT t_ok((SELECT link_type FROM record_product_click(2, NULL, 'visitor_1')) = 'affiliate', 'duplicate click still redirects');
SELECT t_ok((SELECT COUNT(*) FROM record_product_click(1, NULL, 'visitor_1')) = 0, 'unpublished product gives no redirect');
SELECT t_ok((SELECT COUNT(*) FROM record_product_click(999, NULL, 'visitor_1')) = 0, 'unknown product gives no redirect');
SELECT t_fails($$INSERT INTO product_clicks (product_id, profile_id, destination_type) VALUES (2, 1, 'regular')$$, 'anon cannot insert clicks directly');
SELECT t_fails($$INSERT INTO storefront_views (profile_id) VALUES (1)$$, 'anon cannot insert views directly');
SELECT t_ok((SELECT COUNT(*) FROM product_clicks) = 0, 'anon cannot read clicks');
SELECT t_fails($$SELECT get_storefront_analytics(NOW() - INTERVAL '1 day', NOW())$$, 'anon cannot call analytics');
SELECT record_storefront_view((SELECT id FROM flink_profiles WHERE handle = 'alice'), 'visitor_1', 'l.instagram.com');
SELECT record_storefront_view((SELECT id FROM flink_profiles WHERE handle = 'alice'), 'visitor_1', NULL);
SELECT record_storefront_view((SELECT id FROM flink_profiles WHERE handle = 'alice'), 'visitor_2', 'https://evil/<script>');
SELECT record_storefront_view((SELECT id FROM flink_profiles WHERE handle = 'bob'), 'visitor_1', NULL);

-- Storage: anon can't write anywhere
SELECT t_fails($$INSERT INTO storage.objects (bucket_id, name) VALUES ('product-images', 'aaaaaaaa-0000-0000-0000-000000000001/x.webp')$$, 'anon cannot upload product images');

-- ---------- Bob tries to touch Alice's data ----------
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :bob, FALSE);
UPDATE public.products SET name = 'pwned' WHERE id = 2;
DELETE FROM public.products WHERE id = 2;
UPDATE public.storefront_settings SET is_enabled = FALSE WHERE user_id = :alice;
DELETE FROM public.collection_products WHERE collection_id = 10;
INSERT INTO public.product_collections (id, user_id, name) VALUES (20, :bob, 'Bob picks');
SELECT t_fails($$INSERT INTO collection_products (collection_id, product_id) VALUES (20, 2)$$, 'cannot add another creator''s product to own collection');
SELECT t_fails($$INSERT INTO collection_products (collection_id, product_id) VALUES (10, 2)$$, 'cannot add to another creator''s collection');
SELECT t_ok((SELECT COUNT(*) FROM product_clicks) = 0, 'other creator cannot read clicks');
SELECT t_ok((get_storefront_analytics(NOW() - INTERVAL '1 day', NOW() + INTERVAL '1 minute') ->> 'total_clicks')::INT = 0, 'other creator analytics exclude Alice''s clicks');
SELECT t_fails($$INSERT INTO storage.objects (bucket_id, name) VALUES ('product-images', 'aaaaaaaa-0000-0000-0000-000000000001/x.webp')$$, 'cannot upload into another creator''s folder');
INSERT INTO storage.objects (bucket_id, name) VALUES ('product-images', 'bbbbbbbb-0000-0000-0000-000000000002/ok.webp');

RESET ROLE;
SELECT t_ok((SELECT name FROM products WHERE id = 2) = 'Headphones', 'other creator could not update or delete product');
SELECT t_ok((SELECT is_enabled FROM storefront_settings WHERE user_id = :alice), 'other creator could not disable store');
SELECT t_ok((SELECT COUNT(*) FROM collection_products WHERE collection_id = 10) = 2, 'other creator could not remove collection items');
SELECT t_ok((SELECT COUNT(*) FROM product_clicks) = 1, 'duplicate click within 30s recorded once');
SELECT t_ok((SELECT referrer FROM product_clicks) = 'l.instagram.com', 'referrer host stored');
SELECT t_ok((SELECT COUNT(*) FROM storefront_views WHERE profile_id = (SELECT id FROM flink_profiles WHERE handle = 'alice')) = 2, 'views deduped per visitor');
SELECT t_ok((SELECT COUNT(*) FROM storefront_views WHERE referrer IS NOT NULL AND referrer <> 'l.instagram.com') = 0, 'invalid referrer discarded');
SELECT t_ok((SELECT COUNT(*) FROM storefront_views WHERE profile_id = (SELECT id FROM flink_profiles WHERE handle = 'bob')) = 0, 'no view recorded for store that is not enabled');

-- ---------- Collections, attribution, analytics ----------
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :alice, FALSE);
UPDATE public.product_collections SET is_published = TRUE WHERE id = 10;

RESET ROLE;
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', FALSE);
SELECT t_ok((SELECT array_agg(product_id) FROM collection_products) = ARRAY[2::BIGINT], 'published collection shows only published products');
SELECT record_product_click(2, 10, 'visitor_2');
SELECT record_product_click(2, 20, 'visitor_3');

-- Rate limit: 40 distinct products would be needed; simulate with 35 rapid clicks on one product by distinct ids is deduped,
-- so seed history directly and check the cap.
RESET ROLE;
INSERT INTO product_clicks (product_id, profile_id, visitor_id, destination_type, clicked_at)
SELECT 2, (SELECT id FROM flink_profiles WHERE handle = 'alice'), 'spammer', 'affiliate', NOW() - INTERVAL '40 seconds'
FROM generate_series(1, 30);
SET ROLE anon;
SELECT record_product_click(2, NULL, 'spammer');
RESET ROLE;
SELECT t_ok((SELECT COUNT(*) FROM product_clicks WHERE visitor_id = 'spammer') = 30, 'rate limit stops recording after 30 clicks/minute');
SELECT t_ok((SELECT collection_id FROM product_clicks WHERE visitor_id = 'visitor_2') = 10, 'click attributed to published collection');
SELECT t_ok((SELECT collection_id FROM product_clicks WHERE visitor_id = 'visitor_3') IS NULL, 'foreign collection id not attributed');
DELETE FROM product_clicks WHERE visitor_id = 'spammer';

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :alice, FALSE);
SELECT t_ok((SELECT COUNT(*) FROM product_clicks) = 3, 'owner reads own clicks');
WITH a AS (SELECT get_storefront_analytics(NOW() - INTERVAL '1 day', NOW() + INTERVAL '1 minute') AS j)
SELECT t_ok(
  (j ->> 'total_views')::INT = 2 AND (j ->> 'unique_visitors')::INT = 2
  AND (j ->> 'total_clicks')::INT = 3 AND (j ->> 'unique_clickers')::INT = 3
  AND (j -> 'products' -> 0 ->> 'product_id')::INT = 2
  AND (j -> 'collections' -> 0 ->> 'clicks')::INT = 1
  AND jsonb_array_length(j -> 'daily') >= 1,
  'owner analytics aggregate views, clicks, products and collections'
) FROM a;

-- ---------- Private profile hides the storefront ----------
UPDATE public.flink_profiles SET is_private = TRUE WHERE user_id = :alice;
RESET ROLE;
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', FALSE);
SELECT t_ok((SELECT COUNT(*) FROM products) = 0, 'private profile hides products');
SELECT t_ok((SELECT COUNT(*) FROM record_product_click(2, NULL, 'visitor_9')) = 0, 'private profile gives no redirect');
RESET ROLE;

-- ---------- Account deletion cascades ----------
DELETE FROM public.users WHERE id = :alice;
SELECT t_ok((SELECT COUNT(*) FROM products) = 0 AND (SELECT COUNT(*) FROM product_clicks) = 0, 'deleting user removes products and clicks');

\echo 'ALL STOREFRONT RLS TESTS PASSED'
