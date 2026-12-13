/* FX Devices and FXD Effects checkouts: PayPal buttons for a license ($93 / $59), with an optional discount
   code. /api/paypal/webhook creates the order (so the price is set on the server), then captures it after
   the buyer approves, checks it with PayPal and returns the key. Each checkout is a set of elements whose
   ids start with its prefix (fxd-paypal, fxd-price ...; fxe-paypal ...), set up by checkout() below. */
(function () {
  'use strict';
  const CHECKOUTS = [
    { prefix: 'fxd', product: 'fx-devices', name: 'FX Devices', list: '93.00', setup: 'setup',
      linked: ' Go back to REAPER: FX Devices activates on its own in a few seconds.' },
    { prefix: 'fxe', product: 'fxd-effects', name: 'FXD Effects', list: '59.00', setup: 'fxe-setup',
      linked: ' Go back to REAPER: the Script Manager (or the effect\'s window) activates on its own in a few seconds.' }
  ];
  CHECKOUTS.forEach(c => { if (document.getElementById(c.prefix + '-paypal')) checkout(c); });

  function checkout(C) {
  const $ = id => document.getElementById(C.prefix + '-' + id);
  const host = $('paypal');
  const msg = $('buy-msg');
  const done = $('buy-done');
  const keyEl = $('key');
  const mailEl = $('key-mail');
  const copyBtn = $('copy');
  const say = (text, bad) => { msg.textContent = text || ''; msg.classList.toggle('bad', !!bad); };

  function showKey(json) {
    done.hidden = false;
    host.hidden = true;
    keyEl.textContent = json.licenseKey || '';
    const email = json.email;
    const where = json.emailSource === 'link' ? 'the account you signed in with for REAPER'
      : json.emailSource === 'account' ? 'the email on your account' : 'the email you gave at checkout';
    mailEl.textContent = !email ? '' : json.emailSent
      ? `We also emailed it to ${email}, ${where}.`
      : `Keep it safe. It's linked to ${email}, but the email with it could not be sent.`;
    if (json.emailSource === 'link') {
      mailEl.textContent += C.linked + ' If REAPER stopped waiting, click Sign in with browser again and sign in as ' + email + '.';
    }
    say('');
    showSetup(email);
  }

  // The setup steps under the license card: fill in the email to sign in with and bring them into view
  function showSetup(email) {
    const setup = document.getElementById(C.setup);
    if (!setup) return;
    if (email) setup.querySelectorAll('.setup-email').forEach(el => { el.textContent = email; });
    setup.hidden = false;
    requestAnimationFrame(() => {
      setup.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setup.focus({ preventScroll: true });
    });
  }

  // Signed in on coolreaperscripts.com? Then the key goes to the account's email. The session lives in
  // localStorage (Supabase); supabase-js is loaded only to refresh an expired token at payment time.
  const SB_URL = 'https://txevakkpyrnbrwbqizov.supabase.co';
  const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR4ZXZha2tweXJuYnJ3YnFpem92Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUxNDQ4MzcsImV4cCI6MjA4MDcyMDgzN30.T7PDcDzQ5Vn9NqRG6-34wizqznMWHt0aHKc0Osv2D7w';
  const SB_KEY = 'sb-txevakkpyrnbrwbqizov-auth-token';
  const SB_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.3/dist/umd/supabase.js';
  function storedSession() {
    try { const s = JSON.parse(localStorage.getItem(SB_KEY) || 'null'); return s && s.user && s.user.email ? s : null; } catch (_) { return null; }
  }
  async function accessToken() {
    const stored = storedSession();
    if (!stored) return null;
    if (stored.expires_at && stored.expires_at * 1000 > Date.now() + 60000) return stored.access_token;
    try {
      if (!window.supabase) await new Promise((ok, bad) => { const s = document.createElement('script'); s.src = SB_JS; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
      const client = window.supabase.createClient(SB_URL, SB_ANON, { auth: { persistSession: true, autoRefreshToken: false } });
      const { data } = await client.auth.getSession();
      return (data && data.session && data.session.access_token) || null;
    } catch (_) { return null; }
  }
  // Came from the script's sign-in page (/link)? Its code goes with the payment, so the key lands on
  // the account REAPER is waiting on, whichever browser or account this page is in.
  const linkCode = (() => {
    try {
      const q = new URLSearchParams(location.search).get('link');
      if (q) { sessionStorage.setItem('crs_buy_link', q); return q; }
      return sessionStorage.getItem('crs_buy_link') || null;
    } catch (_) { return null; }
  })();
  const signedInEl = $('signed-in');
  const sess = storedSession();
  if (signedInEl && linkCode) signedInEl.textContent = 'Your key goes to the account you signed in with for REAPER.';
  else if (signedInEl && sess) signedInEl.textContent = `Signed in as ${sess.user.email}. Your key will be sent there.`;

  // Discount code: the server checks it and applies it when it creates the order
  let code = '';
  const codeForm = $('code-form');
  const codeIn = $('code');
  const codeMsg = $('code-msg');
  const priceEl = $('price');
  const wasEl = $('was');
  const codeSay = (text, cls) => { codeMsg.textContent = text || ''; codeMsg.className = 'buy-code-msg' + (cls ? ' ' + cls : ''); };
  // Meta ads measurement (assets/meta-pixel.js; does nothing when it isn't on the page or is off)
  const track = (name, data, id) => { if (window.crsTrack) window.crsTrack(name, data, id); };
  const setPrice = p => { priceEl.textContent = String(p).replace(/\.00$/, ''); wasEl.hidden = p === C.list; };
  async function api(body) {
    const resp = await fetch('/api/paypal/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok || !json.ok) throw new Error(json.error || 'The server did not answer');
    return json;
  }
  codeForm.addEventListener('submit', async e => {
    e.preventDefault();
    applyCode(codeIn.value.trim(), false);
  });
  // An ad link carries ?code=...: keep it for this visit (so it still applies after moving to /pricing)
  // and fill it in for the products it fits. A code that doesn't fit this product is dropped quietly.
  const PROMO_KEY = 'crs-promo-code';
  const urlCode = new URLSearchParams(location.search).get('code');
  try { if (urlCode) sessionStorage.setItem(PROMO_KEY, urlCode.slice(0, 40)); } catch (_) {}
  let promo = urlCode;
  try { promo = promo || sessionStorage.getItem(PROMO_KEY); } catch (_) {}
  if (promo) { codeIn.value = promo; applyCode(promo, true); }

  // Codes stack: a new code goes on top of the one already applied (the server says which ones combine).
  // If the two can't go together, the new one replaces the old one when it works on its own.
  const splitCodes = s => String(s || '').split(/[,+;&]/).map(x => x.trim()).filter(Boolean);
  const norm = s => s.toUpperCase().replace(/[\s-]+/g, '');
  let stackable = [];
  async function applyCode(c, quiet) {
    const had = splitCodes(code);
    const typed = splitCodes(c);
    if (!typed.length) { code = ''; stackable = []; setPrice(C.list); codeSay(''); return; }
    const typedN = typed.map(norm);
    const stacked = had.filter(h => !typedN.includes(norm(h))).concat(typed);
    // had codes that stack (from the last answer, in order) stay when the new one replaces the rest
    const keep = had.filter((h, i) => stackable[i] && !typedN.includes(norm(h))).concat(typed);
    const tries = [stacked, keep, typed].filter((t, i, all) => all.findIndex(x => x.join() === t.join()) === i);
    codeSay('Checking…');
    let lastErr = null;
    for (const t of tries) {
      try {
        const q = await api({ action: 'quote', product: C.product, code: t.join(', '), accessToken: await accessToken(), linkCode });
        code = t.join(', ');
        stackable = (q.discounts || []).length === t.length ? q.discounts.map(d => !!d.stackable) : [];
        codeIn.value = code;
        setPrice(q.price);
        const ds = q.discounts || [];
        codeSay(ds.length > 1 ? `${ds.map(d => `${d.label} ${d.percent}%`).join(' + ')} stacked: ${q.percent}% off applied.` : `${(ds[0] && ds[0].label) || q.label}: ${q.percent}% off applied.`, 'ok');
        return;
      } catch (err) { lastErr = err; }
    }
    if (had.length) codeIn.value = code;
    if (quiet) { if (!had.length) codeIn.value = ''; codeSay(''); } else codeSay(lastErr.message, 'bad');
  }

  copyBtn.addEventListener('click', () => {
    const k = keyEl.textContent;
    if (!k || !navigator.clipboard) return;
    navigator.clipboard.writeText(k).then(() => { copyBtn.textContent = 'Copied'; setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500); }, () => {});
  });

  function render() {
    host.textContent = '';
    window.paypal.Buttons({
      style: { layout: 'vertical', color: 'white', shape: 'rect', label: 'pay', height: 48 },
      createOrder: async () => api({ action: 'create', product: C.product, code, accessToken: await accessToken(), linkCode }).then(j => {
        track('InitiateCheckout', { content_ids: [C.product], content_name: C.name, content_type: 'product', value: Number(priceEl.textContent) || Number(C.list), currency: 'USD' });
        return j.id;
      }, err => {
        say(`Could not start the checkout: ${err.message}`, true);
        throw err;
      }),
      onApprove: async data => {
        say('Payment approved. Getting your license key…');
        let json;
        try {
          json = await api({ orderId: data.orderID, accessToken: await accessToken(), linkCode });
        } catch (err) {
          say(`The key didn't arrive: ${err.message}. If PayPal charged you, email us with PayPal order ${data.orderID} and we'll send it.`, true);
          return;
        }
        track('Purchase', { content_ids: [C.product], content_name: C.name, content_type: 'product', value: Number(priceEl.textContent) || Number(C.list), currency: 'USD' }, data.orderID);
        codeForm.hidden = true;
        codeSay('');
        showKey(json);
      },
      onCancel: () => say('Payment cancelled. You can try again any time.'),
      // Keep the checkout's own message if creating the order already failed
      onError: err => { console.error('PayPal error:', err); if (!msg.classList.contains('bad')) say('PayPal hit an error. Please try again.', true); }
    }).render(host).catch(() => say('PayPal could not load. Refresh the page to try again.', true));
  }

  // Load the PayPal SDK only when the license section is near, so the rest of the page stays fast
  let loading = false;
  function load() {
    if (loading) return; loading = true;
    if (window.paypal && window.paypal.Buttons) { render(); return; }
    const fail = text => { host.textContent = ''; say(text, true); };
    // The client id comes from the server, so the button uses the same PayPal app as the checkout.
    // Shared with script.js: the pricing page has both checkouts and must load the SDK once.
    window.crsPayPalSdk = window.crsPayPalSdk || fetch('/api/paypal/webhook').then(r => r.json()).then(cfg => {
      if (!cfg.ok || !cfg.clientId) throw new Error(cfg.error || 'no client id');
      return new Promise((ok, bad) => {
        const s = document.createElement('script');
        s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(cfg.clientId) + '&currency=USD&intent=capture';
        s.onload = ok;
        s.onerror = () => bad(new Error('sdk'));
        document.head.appendChild(s);
      });
    });
    window.crsPayPalSdk.then(render, err => fail(err && err.message === 'sdk'
      ? 'PayPal could not load. Check your connection or ad blocker, then refresh.'
      : 'The checkout is not available right now. Please try again later.'));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '800px 0px' });
    io.observe(host);
  } else load();
  if (location.hash === '#buy' || location.hash === '#' + C.product) load();
  }
})();
