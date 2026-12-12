// The ended Early testers code (api/_lib/discounts.js trialsBefore) through the checkout's quote and create,
// against a stand-in Supabase and PayPal: only emails with a trial from before the cutoff still get 40% off.
//   node tools/discount-rules-test.js .
const path = require('path'), Module = require('module');
const site = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const day = 86400e3;
const cutoff = new Date('2026-12-12T12:06:16Z').getTime();
const db = { trials: [
  { email: 'old@x', product: 'fx-devices', started_at: new Date(cutoff - 5 * day).toISOString(), expires_at: new Date(cutoff + 25 * day).toISOString() },
  { email: 'oldover@x', product: 'vertical-fx-list', started_at: new Date(cutoff - 60 * day).toISOString(), expires_at: new Date(cutoff - 30 * day).toISOString() },
  { email: 'nostart@x', product: 'fx-devices', expires_at: new Date(cutoff - 30 * day).toISOString() },
  { email: 'new@x', product: 'fx-devices', started_at: new Date(cutoff + day).toISOString(), expires_at: new Date(cutoff + 31 * day).toISOString() }],
  license_links: [{ user_code: 'ABCD-1234', email: 'old@x', product: 'fx-devices' }] };
function q(table) {
  const f = [];
  const run = () => (db[table] || []).filter(x => f.every(fn => fn(x)));
  const api = { select: () => api, limit: () => api, order: () => api, is: () => api, gt: () => api,
    eq(k, v) { f.push(x => x[k] === v); return api; }, in(k, v) { f.push(x => v.includes(x[k])); return api; },
    single() { const r = run(); return Promise.resolve(r.length === 1 ? { data: r[0], error: null } : { data: null, error: { message: 'not found' } }); },
    maybeSingle() { return Promise.resolve({ data: run()[0] || null, error: null }); },
    then(ok, bad) { return Promise.resolve({ data: run(), error: null }).then(ok, bad); } };
  return api;
}
process.env.SUPABASE_URL = 'x'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'y';
process.env.PAYPAL_CLIENT_ID = 'id'; process.env.PAYPAL_CLIENT_SECRET = 'secret';
const load = Module._load;
Module._load = function (req, ...a) {
  return req === '@supabase/supabase-js' ? { createClient: () => ({ from: q, auth: { getUser: t => Promise.resolve(t && t.startsWith('tok:') ? { data: { user: { email: t.slice(4) } }, error: null } : { data: null, error: { message: 'bad' } }) } }) } : load.call(this, req, ...a);
};
const orders = [];
global.fetch = async (url, opts) => {
  const body = opts && opts.body && String(opts.body);
  if (url.endsWith('/v1/oauth2/token')) return { ok: true, status: 200, json: async () => ({ access_token: 'T' }) };
  if (url.endsWith('/v2/checkout/orders')) { const b = JSON.parse(body); orders.push(b); return { ok: true, status: 201, json: async () => ({ id: 'ORDER' + orders.length }) }; }
  throw new Error('unexpected fetch ' + url);
};
const handler = require(path.join(site, 'api/paypal/webhook.js'));
function call(body) {
  return new Promise(done => {
    const res = { headers: {}, setHeader() {}, status(c) { this.code = c; return this; }, json(j) { done({ code: this.code, json: j }); } };
    handler({ method: 'POST', body, query: {} }, res);
  });
}
let fail = 0;
const want = (label, got, exp) => { const ok = Object.entries(exp).every(([k, v]) => got[k] === v); if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${JSON.stringify(got)}`); };
(async () => {
  const quote = async (product, code, extra) => { const r = await call(Object.assign({ action: 'quote', product, code }, extra)); return { code: r.code, price: r.json.price || null, error: r.json.error || null }; };
  want('signed out: refused', await quote('fx-devices', 'EARLYTESTERS'), { code: 400, price: null });
  want('trial before cutoff (signed in): 40% off', await quote('fx-devices', 'early-testers', { accessToken: 'tok:old@x' }), { code: 200, price: '55.80' });
  want('trial before cutoff (REAPER link code): 40% off', await quote('fx-devices', 'EARLYTESTERS', { linkCode: 'ABCD-1234' }), { code: 200, price: '55.80' });
  want('FXD trial also covers FXD Effects', await quote('fxd-effects', 'EARLYTESTERS', { accessToken: 'tok:old@x' }), { code: 200, price: '35.40' });
  want('expired trial from before: still 40% off', await quote('vertical-fx-list', 'EARLYTESTERS', { accessToken: 'tok:oldover@x' }), { code: 200, price: '53.40' });
  want('old trial row without start time: counts', await quote('fx-devices', 'EARLYTESTERS', { accessToken: 'tok:nostart@x' }), { code: 200, price: '55.80' });
  want('trial after cutoff: refused', await quote('fx-devices', 'EARLYTESTERS', { accessToken: 'tok:new@x' }), { code: 400, price: null });
  want('no trial at all: refused', await quote('fx-devices', 'EARLYTESTERS', { accessToken: 'tok:nobody@x' }), { code: 400, price: null });
  want('trial of another product: refused', await quote('vertical-fx-list', 'EARLYTESTERS', { accessToken: 'tok:old@x' }), { code: 400, price: null });
  want('LAUNCH20 unchanged for anyone', { code: (await call({ action: 'quote', product: 'fx-devices', code: 'nope' })).code }, { code: 400 });
  want('no code: list price', await quote('fx-devices', ''), { code: 200, price: '93.00' });
  const c1 = await call({ action: 'create', product: 'fx-devices', code: 'EARLYTESTERS' });
  want('create signed out: refused, no order', { code: c1.code, orders: orders.length }, { code: 400, orders: 0 });
  const c2 = await call({ action: 'create', product: 'fx-devices', code: 'EARLYTESTERS', accessToken: 'tok:old@x' });
  want('create for earlier trial user: order at 55.80', { code: c2.code, price: c2.json.price, value: orders[0] && orders[0].purchase_units[0].amount.value }, { code: 200, price: '55.80', value: '55.80' });
  console.log('refusal text:', (await quote('fx-devices', 'EARLYTESTERS', { accessToken: 'tok:new@x' })).error);
  console.log('signed-out text:', (await quote('fx-devices', 'EARLYTESTERS')).error);
  console.log(`${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
