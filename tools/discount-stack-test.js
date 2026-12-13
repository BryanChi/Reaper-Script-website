// Stacked and one-time discount codes (api/_lib/discounts.js stackable / singleUse) through the checkout's
// quote, create and capture, against an in-memory store and a stand-in PayPal. The one-time code isn't in
// the repo (only its hash), so pass it:   node tools/discount-stack-test.js . <one-time 15% code>
const path = require('path');
const site = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const ONCE = process.argv[3];
if (!ONCE) { console.error('Pass the one-time code as the second argument'); process.exit(2); }
delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_ROLE_KEY;
process.env.PAYPAL_CLIENT_ID = 'id'; process.env.PAYPAL_CLIENT_SECRET = 'secret';
const store = require(path.join(site, 'api/_lib/store.js'));
// A REAPER link code for an earlier trial user (the Early testers code needs one)
store.getMemoryStore().trials['old@x|fx-devices'] = { email: 'old@x', product: 'fx-devices', startedAt: Date.parse('2026-12-01T00:00:00Z'), expiresAt: Date.now() + 1e9 };
store.linkEmailForPurchase = async code => (code === 'OLD' ? 'old@x' : null);
const orders = {};
let n = 0, captures = 0;
global.fetch = async (url, opts) => {
  const body = opts && opts.body && String(opts.body);
  const ok = j => ({ ok: true, status: 200, json: async () => j });
  if (url.endsWith('/v1/oauth2/token')) return ok({ access_token: 'T' });
  if (url.endsWith('/v2/checkout/orders')) { const id = 'ORDER' + (++n); const b = JSON.parse(body); orders[id] = { id, status: 'CREATED', payer: { email_address: `buyer${n}@x` }, purchase_units: b.purchase_units }; return ok({ id }); }
  const m = url.match(/\/v2\/checkout\/orders\/([^/]+)(\/capture)?$/);
  if (m) {
    const o = orders[m[1]];
    if (m[2]) { captures++; o.status = 'COMPLETED'; o.purchase_units[0].payments = { captures: [{ status: 'COMPLETED', amount: o.purchase_units[0].amount }] }; }
    return ok(o);
  }
  throw new Error('unexpected fetch ' + url);
};
const handler = require(path.join(site, 'api/paypal/webhook.js'));
const call = body => new Promise(done => {
  const res = { setHeader() {}, status(c) { this.code = c; return this; }, json(j) { done({ code: this.code, json: j }); } };
  handler({ method: 'POST', body, query: {} }, res);
});
let fail = 0;
const want = (label, got, exp) => { const ok = Object.entries(exp).every(([k, v]) => got[k] === v); if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${JSON.stringify(got)}`); };
const quote = async (code, extra) => { const r = await call(Object.assign({ action: 'quote', product: 'fx-devices', code }, extra)); return { code: r.code, price: r.json.price || null, percent: r.json.percent, label: r.json.label || null, error: r.json.error || null }; };
const approve = id => { orders[id].status = 'APPROVED'; };
(async () => {
  want('one-time alone: 15% off', await quote(ONCE), { code: 200, price: '79.05', percent: 15 });
  want('with LAUNCH20: 0.8 x 0.85 = 32% off', await quote(`LAUNCH20, ${ONCE}`), { code: 200, price: '63.24', percent: 32 });
  want('with Early testers: 0.6 x 0.85 = 49% off', await quote(`${ONCE} + EARLYTESTERS`, { linkCode: 'OLD' }), { code: 200, price: '47.43', percent: 49 });
  want('as a codes list', await quote(undefined, { codes: ['EARLYTESTERS', ONCE], linkCode: 'OLD' }), { code: 200, price: '47.43' });
  want('Early testers rule still applies when stacked', await quote(`EARLYTESTERS,${ONCE}`), { code: 400, price: null });
  want('LAUNCH20 + Early testers: still not together', await quote('LAUNCH20,EARLYTESTERS', { linkCode: 'OLD' }), { code: 400 });
  want('same code twice counts once', await quote(`${ONCE},${ONCE}`), { code: 200, price: '79.05' });
  want('not for FXD Effects', { code: (await call({ action: 'quote', product: 'fxd-effects', code: ONCE })).code }, { code: 400 });
  want('one bad code refuses all', await quote(`LAUNCH20,NOPE`), { code: 400 });

  // Two orders made before either is paid: only the first payment goes through
  const a = await call({ action: 'create', product: 'fx-devices', code: `LAUNCH20,${ONCE}` });
  const b = await call({ action: 'create', product: 'fx-devices', code: ONCE });
  want('order A at 63.24', { code: a.code, value: orders[a.json.id].purchase_units[0].amount.value }, { code: 200, value: '63.24' });
  approve(a.json.id); approve(b.json.id);
  const pa = await call({ orderId: a.json.id });
  want('A paid, key issued', { code: pa.code, ok: pa.json.ok, captures }, { code: 200, ok: true, captures: 1 });
  const pb = await call({ orderId: b.json.id });
  want('B refused before capture (no money taken)', { code: pb.code, captures }, { code: 409, captures: 1 });
  want('A again: same key, still fine', { code: (await call({ orderId: a.json.id })).code }, { code: 200 });
  want('quote after use: refused', await quote(ONCE), { code: 400 });
  console.log('used text:', (await quote(ONCE)).error);
  want('other codes unaffected', await quote('LAUNCH20'), { code: 200, price: '74.40' });
  console.log(`${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
