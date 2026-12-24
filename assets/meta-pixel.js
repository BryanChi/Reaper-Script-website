/* Ad measurement for FX Devices and FXD Effects: Meta (Facebook/Instagram) pixel + Google Ads tag (YouTube ads).
   Off until PIXEL_ID is set (Meta Events Manager > Data sources > the pixel's ID).
   Visitors in Europe (by time zone) see a small Allow / No thanks bar first, and nothing loads
   for anyone who sends Global Privacy Control. Pages and checkouts report through window.crsTrack:
     crsTrack('StartTrial', {...})  Script Manager download (where the free trial starts) or the site's trial form
     crsTrack('InitiateCheckout', {...}) / crsTrack('Purchase', {value, currency}, orderId)
   The order id is sent as eventID, so a later server-side Conversions API event can be de-duplicated.
   Google Ads gets the same two conversions: StartTrial -> "FXD trial download", Purchase -> "CRS purchase". */
(function () {
  'use strict';
  // Ad links carry a discount code (?code=LAUNCH20): keep it for this visit so the checkout on /pricing
  // fills it in (fx-devices/buy.js reads the same key). Not tracking, so it runs whatever the consent.
  try {
    const promo = new URLSearchParams(location.search).get('code');
    if (promo) sessionStorage.setItem('crs-promo-code', promo.slice(0, 40));
  } catch (_) {}
  const PIXEL_ID = '4159077324310098';
  const GADS_ID = 'AW-819123957';  // Google Ads account 392-654-8149
  const GADS_LABEL = { StartTrial: 'mTdsCP_AlMkdEPWty4YD', Purchase: 'OoTACILBlMkdEPWty4YD' };
  const KEY = 'crs-ads-consent';
  const queue = [];
  let ready = false;
  window.crsTrack = function (name, data, eventId) {
    if (!PIXEL_ID) return;
    if (!ready) { queue.push([name, data, eventId]); return; }
    send(name, data, eventId);
  };
  if (!PIXEL_ID || navigator.globalPrivacyControl) return;

  const STANDARD = ['PageView', 'ViewContent', 'Lead', 'StartTrial', 'InitiateCheckout', 'Purchase'];
  function send(name, data, eventId) {
    const how = STANDARD.indexOf(name) >= 0 ? 'track' : 'trackCustom';
    window.fbq(how, name, data || {}, eventId ? { eventID: String(eventId) } : undefined);
    if (window.gtag && GADS_LABEL[name]) {
      const g = { send_to: GADS_ID + '/' + GADS_LABEL[name] };
      if (name === 'Purchase') {
        g.value = (data && data.value) || 0;
        g.currency = (data && data.currency) || 'USD';
        if (eventId) g.transaction_id = String(eventId);
      }
      window.gtag('event', 'conversion', g);
    }
  }

  function loadGoogle() {
    const t = document.createElement('script');
    t.async = true;
    t.src = 'https://www.googletagmanager.com/gtag/js?id=' + GADS_ID;
    document.head.appendChild(t);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GADS_ID);
  }

  function load() {
    /* Meta's standard base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
    loadGoogle();
    ready = true;
    const page = PRODUCT_PAGES[location.pathname.replace(/\/+$/, '') || '/'];
    if (page) send('ViewContent', page);
    queue.splice(0).forEach(q => send(q[0], q[1], q[2]));
  }

  const PRODUCT_PAGES = {
    '/fx-devices': { content_ids: ['fx-devices'], content_name: 'FX Devices', content_type: 'product', value: 93, currency: 'USD' },
    '/fxd-effects': { content_ids: ['fxd-effects'], content_name: 'FXD Effects', content_type: 'product', value: 59, currency: 'USD' },
    '/vertical-fx-list': { content_ids: ['vertical-fx-list'], content_name: 'Vertical FX List', content_type: 'product', value: 89, currency: 'USD' },
    '/prism-eq': { content_ids: ['prism-eq'], content_name: 'Prism EQ', content_type: 'product' }
  };
  const PRODUCT_OF_PAGE = { '/fx-devices': 'fx-devices', '/fxd-effects': 'fxd-effects', '/vertical-fx-list': 'vertical-fx-list', '/prism-eq': 'prism-eq' };

  // The free trial starts with the Script Manager download, so that click counts as StartTrial
  // (the Meta Sales campaign optimises for it; Lead is only offered to Leads campaigns)
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="Cool%20Reaper%20Script%20Manager.lua"], a[href*="Cool Reaper Script Manager.lua"]');
    if (!a) return;
    const product = PRODUCT_OF_PAGE[location.pathname.replace(/\/+$/, '')] || 'script-manager';
    const value = { 'fx-devices': 93, 'fxd-effects': 59, 'vertical-fx-list': 89 }[product];
    window.crsTrack('StartTrial', { content_ids: [product], content_name: product, content_category: 'trial download', value: 0, currency: 'USD', predicted_ltv: value || 0 });
  }, true);

  function inEurope() {
    try { return /^(Europe|Atlantic\/(Reykjavik|Canary|Madeira|Faroe))\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); }
    catch (_) { return false; }
  }

  function ask() {
    const bar = document.createElement('div');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookies');
    bar.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:9999;max-width:360px;padding:12px 14px;'
      + 'background:#111;color:#ddd;border:1px solid #333;border-radius:8px;font:13px/1.45 system-ui,sans-serif;'
      + 'box-shadow:0 6px 24px rgba(0,0,0,.4)';
    bar.innerHTML = 'We use Meta and Google ad tags to see which of our ads work. <a href="/privacy/" style="color:#49CC85">Privacy</a>'
      + '<div style="margin-top:8px;display:flex;gap:8px;justify-content:flex-end">'
      + '<button type="button" data-v="no" style="background:none;color:#aaa;border:1px solid #444;border-radius:6px;padding:5px 10px;cursor:pointer">No thanks</button>'
      + '<button type="button" data-v="yes" style="background:#49CC85;color:#000;border:0;border-radius:6px;padding:5px 12px;cursor:pointer;font-weight:600">Allow</button></div>';
    bar.addEventListener('click', e => {
      const v = e.target.getAttribute && e.target.getAttribute('data-v');
      if (!v) return;
      try { localStorage.setItem(KEY, v); } catch (_) {}
      bar.remove();
      if (v === 'yes') load();
    });
    document.body.appendChild(bar);
  }

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (_) {}
  if (saved === 'no') return;
  if (saved === 'yes' || !inEurope()) { load(); return; }
  if (document.body) ask(); else document.addEventListener('DOMContentLoaded', ask);
})();
