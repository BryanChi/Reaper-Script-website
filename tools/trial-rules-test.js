// The trial rules (api/_lib/store.js startTrial, trialUsed, verifyLicense) against a stand-in Supabase or
// the memory store: an FX Devices trial, running or over, means no separate FXD Effects trial.
//   node tools/trial-rules-test.js . db     and     node tools/trial-rules-test.js . mem
const path = require('path'), Module = require('module');
const site = process.argv[2], useDb = process.argv[3] === 'db';
const day = 86400e3, now = Date.now();
const db = { users: [], licenses: [{ license_key: 'LIC-FXD', email: 'owner@x', product: 'fx-devices', status: 'active' }],
  trials: [
    { email: 'fxdover@x', product: 'fx-devices', license_key: 'T-FXDOVER', expires_at: new Date(now - day).toISOString() },
    { email: 'fxdrun@x', product: 'fx-devices', license_key: 'T-FXDRUN', expires_at: new Date(now + 5 * day).toISOString() },
    { email: 'effover@x', product: 'fxd-effects', license_key: 'T-EFFOVER', expires_at: new Date(now - day).toISOString() }],
  license_links: [], device_activations: [] };
function q(table) {
  const f = []; let upd = null, ins = null;
  const run = () => { if (ins) { db[table].push(ins); return [ins]; } const r = db[table].filter(x => f.every(fn => fn(x))); if (upd) r.forEach(x => Object.assign(x, upd)); return r; };
  const api = { select: () => api, limit: () => api, order: () => api, is: () => api,
    eq(k, v) { f.push(x => x[k] === v); return api; }, in(k, v) { f.push(x => v.includes(x[k])); return api; },
    update(u) { upd = u; return api; }, upsert(r) { if (table === 'trials') ins = Object.assign({}, r); return api; },
    single() { const r = run(); return Promise.resolve(r.length === 1 ? { data: r[0], error: null } : { data: null, error: { message: 'not found' } }); },
    maybeSingle() { return Promise.resolve({ data: run()[0] || null, error: null }); },
    then(ok, bad) { return Promise.resolve({ data: run(), error: null }).then(ok, bad); } };
  return api;
}
if (useDb) {
  process.env.SUPABASE_URL = 'x'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'y';
  const load = Module._load;
  Module._load = function (req, ...a) { return req === '@supabase/supabase-js' ? { createClient: () => ({ from: q, auth: {} }) } : load.call(this, req, ...a); };
}
const store = require(path.resolve(site || path.join(__dirname, '..'), 'api/_lib/store.js'));
if (!useDb) { const m = store.getMemoryStore(); for (const t of db.trials) m.trials[`${t.email}|${t.product}`] = { email: t.email, product: t.product, licenseKey: t.license_key, expiresAt: new Date(t.expires_at).getTime() }; }
let fail = 0;
const want = (label, got, exp) => { const ok = Object.entries(exp).every(([k, v]) => got[k] === v); if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${JSON.stringify(got)}`); };
(async () => {
  const pick = r => ({ status: r.status, licenseKey: r.licenseKey || null });
  want('FXD trial over: no FXD Effects trial', pick(await store.startTrial('fxdover@x', 'fxd-effects')), { status: 'expired', licenseKey: null });
  want('FXD trial running: FXD Effects gets that trial', pick(await store.startTrial('fxdrun@x', 'fxd-effects')), { status: 'trial', licenseKey: 'T-FXDRUN' });
  want('own FXD Effects trial over: stays over', pick(await store.startTrial('effover@x', 'fxd-effects')), { status: 'expired' });
  const fresh = await store.startTrial('new@x', 'fxd-effects');
  want('new email: FXD Effects trial starts', { status: fresh.status, hasKey: !!fresh.licenseKey }, { status: 'trial', hasKey: true });
  const fxd = await store.startTrial('effover@x', 'fx-devices');
  want('FXD Effects trial over: FX Devices trial still starts', { status: fxd.status, hasKey: !!fxd.licenseKey }, { status: 'trial', hasKey: true });
  want('trialUsed: FXD trial over -> no trial button', { used: await store.trialUsed('fxdover@x', 'fxd-effects') }, { used: true });
  want('trialUsed: new account', { used: await store.trialUsed('nobody@x', 'fxd-effects') }, { used: false });
  // the verify the plugins make: FXD's expired trial key for fxd-effects
  const v = await store.verifyLicense('T-FXDOVER', null, 'fxd-effects');
  want('verify: FXD trial key over, asked for FXD Effects', { ok: v.ok, status: v.status }, { ok: false, status: 'expired' });
  const v2 = await store.verifyLicense('T-FXDRUN', null, 'fxd-effects');
  want('verify: FXD trial key running, asked for FXD Effects', { ok: v2.ok, status: v2.status }, { ok: true, status: 'trial' });
  const v3 = await store.verifyLicense('T-EFFOVER', null, 'fx-devices');
  want('verify: FXD Effects key never fits FX Devices', { ok: v3.ok, status: v3.status }, { ok: false, status: 'invalid' });
  console.log(`${useDb ? 'stand-in Supabase' : 'memory store'}: ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
