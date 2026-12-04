/* global process */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isSafeRedirectUrl,
  normalizeProductUrl,
  parsePrice,
  validateProduct,
  validateCollection,
  validateImageFile,
  formatPrice,
  discountPercent,
  buildProductLink,
  parseGoParams,
  fillDailySeries,
  toMonthlySeries,
  clickThroughRate,
} from '../src/utils/storefront.js';

test('normalizes typed product links and rejects unsafe ones', () => {
  assert.equal(normalizeProductUrl('amzn.in/d/abc'), 'https://amzn.in/d/abc');
  assert.equal(normalizeProductUrl(' https://shop.example.com/p?id=1 '), 'https://shop.example.com/p?id=1');
  assert.equal(normalizeProductUrl('javascript:alert(1)'), null);
  assert.equal(normalizeProductUrl('data:text/html,hi'), null);
  assert.equal(normalizeProductUrl('mailto:a@b.com'), null);
  assert.equal(normalizeProductUrl('https://user:pw@evil.example.com'), null);
  assert.equal(normalizeProductUrl('https://localhost/x'), null);
  assert.equal(normalizeProductUrl('ftp://files.example.com'), null);
  assert.equal(normalizeProductUrl(''), null);
});

test('redirect check never adds a scheme and refuses look-alikes', () => {
  assert.equal(isSafeRedirectUrl('https://www.myntra.com/item/1'), true);
  assert.equal(isSafeRedirectUrl('www.myntra.com'), false);
  assert.equal(isSafeRedirectUrl('//evil.example.com'), false);
  assert.equal(isSafeRedirectUrl('javascript://example.com/%0aalert(1)'), false);
  assert.equal(isSafeRedirectUrl('https://a@evil.example.com'), false);
  assert.equal(isSafeRedirectUrl(null), false);
  assert.equal(isSafeRedirectUrl(`https://a.example.com/${'x'.repeat(2048)}`), false);
});

test('parses prices with up to two decimals', () => {
  assert.equal(parsePrice('499'), 499);
  assert.equal(parsePrice('1,299.50'), 1299.5);
  assert.equal(parsePrice('12.345'), null);
  assert.equal(parsePrice('-5'), null);
  assert.equal(parsePrice('abc'), null);
});

const base = { name: 'Lamp', price: '999', currency: 'INR', product_type: 'regular', product_url: 'shop.example.com/lamp' };

test('valid regular product produces a clean payload', () => {
  const { errors, values } = validateProduct({ ...base, description: '  ', category: ' Home ' });
  assert.deepEqual(errors, {});
  assert.equal(values.product_url, 'https://shop.example.com/lamp');
  assert.equal(values.description, null);
  assert.equal(values.category, 'Home');
  assert.equal(values.is_published, false);
});

test('product validation catches each invalid field', () => {
  assert.ok(validateProduct({ ...base, name: '' }).errors.name);
  assert.ok(validateProduct({ ...base, price: 'x' }).errors.price);
  assert.ok(validateProduct({ ...base, currency: 'BTC' }).errors.currency);
  assert.ok(validateProduct({ ...base, original_price: '500' }).errors.original_price);
  assert.ok(validateProduct({ ...base, product_url: 'javascript:alert(1)' }).errors.product_url);
  assert.ok(validateProduct({ ...base, product_url: '' }).errors.product_url);
  assert.ok(validateProduct({ ...base, product_type: 'affiliate' }).errors.affiliate_url);
  assert.deepEqual(
    validateProduct({ ...base, product_type: 'affiliate', product_url: '', affiliate_url: 'https://amzn.to/x' }).errors,
    {}
  );
});

test('collection and image validation', () => {
  assert.ok(validateCollection({ name: ' ' }).errors.name);
  assert.deepEqual(validateCollection({ name: 'Travel Essentials' }).errors, {});
  assert.equal(validateImageFile({ type: 'image/webp', size: 1000 }), null);
  assert.match(validateImageFile({ type: 'image/gif', size: 1000 }), /JPG, PNG or WebP/);
  assert.match(validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024 }), /5 MB/);
  assert.match(validateImageFile(null), /No file/);
});

test('formats prices and discounts', () => {
  assert.equal(formatPrice(1299, 'INR'), '₹1,299');
  assert.equal(formatPrice(19.5, 'USD'), '$19.50');
  assert.equal(discountPercent(750, 1000), 25);
  assert.equal(discountPercent(1000, 750), null);
  assert.equal(discountPercent(1000, null), null);
});

test('tracked links round-trip and reject malformed params', () => {
  const link = buildProductLink(42, { collectionId: 7, visitorId: 'v_abc123', source: 'l.instagram.com' });
  assert.equal(link, '/go/42?c=7&v=v_abc123&s=l.instagram.com');
  const params = Object.fromEntries(new URL(link, 'https://x.test').searchParams);
  assert.deepEqual(parseGoParams({ id: '42', ...params }), {
    productId: '42', collectionId: '7', visitorId: 'v_abc123', source: 'l.instagram.com',
  });
  assert.equal(parseGoParams({ id: '42; drop table' }), null);
  assert.deepEqual(parseGoParams({ id: '1', c: 'x', v: '<script>', s: 'a/b' }), {
    productId: '1', collectionId: null, visitorId: null, source: null,
  });
});

test('analytics series helpers', () => {
  const filled = fillDailySeries([{ day: '2026-01-02', views: 3, clicks: 1 }], '2026-01-01', '2026-01-03');
  assert.deepEqual(filled.map((d) => d.views), [0, 3, 0]);
  const monthly = toMonthlySeries([
    { day: '2026-01-31', views: 1, clicks: 1 },
    { day: '2026-02-01', views: 2, clicks: 0 },
    { day: '2026-02-02', views: 2, clicks: 1 },
  ]);
  assert.deepEqual(monthly, [{ month: '2026-01', views: 1, clicks: 1 }, { month: '2026-02', views: 4, clicks: 1 }]);
  assert.equal(clickThroughRate(1, 3), 33.3);
  assert.equal(clickThroughRate(5, 0), null);
});

// ---------- /go redirect handler ----------

process.env.VITE_SUPABASE_URL = 'https://proj.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'anon-key';
const { default: goHandler } = await import('../api/go.js');

function mockRes() {
  const res = { statusCode: 0, headers: {}, body: '' };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.send = (b) => { res.body = b; return res; };
  res.end = () => res;
  return res;
}

async function callGo(query, rpcRows, { ok = true } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return { ok, status: ok ? 200 : 500, json: async () => rpcRows };
  };
  const res = mockRes();
  await goHandler({ query, headers: { 'x-forwarded-for': '1.2.3.4', 'user-agent': 'UA' } }, res);
  return { res, calls };
}

test('redirects to the destination returned by the database', async () => {
  const { res, calls } = await callGo(
    { id: '5', c: '9', v: 'v_abc123', s: 'l.instagram.com' },
    [{ redirect_url: 'https://amzn.example.in/dp/B0?tag=x-21', link_type: 'affiliate' }]
  );
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.location, 'https://amzn.example.in/dp/B0?tag=x-21');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(calls[0].url, 'https://proj.supabase.co/rest/v1/rpc/record_product_click');
  assert.deepEqual(calls[0].body, { p_product_id: 5, p_collection_id: 9, p_visitor_id: 'v_abc123', p_referrer: 'l.instagram.com' });
});

test('falls back to an anonymous hashed visitor id without exposing the IP', async () => {
  const { calls } = await callGo({ id: '5' }, [{ redirect_url: 'https://a.example.com', link_type: 'regular' }]);
  assert.match(calls[0].body.p_visitor_id, /^s_[0-9a-f]{32}$/);
  assert.doesNotMatch(calls[0].body.p_visitor_id, /1\.2\.3\.4/);
});

test('never redirects to query-supplied or unsafe destinations', async () => {
  const injected = await callGo({ id: '5', url: 'https://evil.example.com' }, []);
  assert.equal(injected.res.statusCode, 404);
  assert.equal(injected.res.headers.location, undefined);

  const unsafe = await callGo({ id: '5' }, [{ redirect_url: 'javascript:alert(1)', link_type: 'regular' }]);
  assert.equal(unsafe.res.statusCode, 404);
  assert.equal(unsafe.res.headers.location, undefined);
});

test('rejects malformed ids without calling the database', async () => {
  const { res, calls } = await callGo({ id: 'abc' }, []);
  assert.equal(res.statusCode, 404);
  assert.equal(calls.length, 0);
});

test('database errors give a 503 page, not a redirect', async () => {
  const { res } = await callGo({ id: '5' }, null, { ok: false });
  assert.equal(res.statusCode, 503);
  assert.equal(res.headers.location, undefined);
});
