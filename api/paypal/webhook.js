const crypto = require('crypto');
const { issuePurchaseLicense, emailFromAccessToken, normalizeEmail, normalizeProduct, linkEmailForPurchase, trialStartedBefore, discountRedemption, claimDiscount, releaseDiscount } = require('../_lib/store');
const PRODUCTS = require('../_lib/products');
const { findDiscounts, discountsByIds, priceFor, discountRefusal } = require('../_lib/discounts');
const { buildPurchaseEmail, sendEmail } = require('../_lib/purchase-email');

// One route, three steps (Vercel's function limit keeps it to one file):
//   { action: 'quote', product, code, accessToken?, linkCode? }   -> the price, with discount codes if they're valid
//      (code may hold several, "EARLYTESTERS, FXD15-..."; stackable ones multiply on top of the other)
//   { action: 'create', product, code, accessToken?, linkCode? }  -> creates the PayPal order here, so the browser can't set the price
// (accessToken / linkCode say who is buying, for a code kept only for earlier trial users)
//   { orderId }                          -> captures the approved order and issues the key
// Everything that decides whether a key is issued (paid, how much, for which script, to whom) is read
// back from PayPal with the account's secret, so a made-up request can't get a key.
const PAYPAL_API = process.env.PAYPAL_ENV === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';

async function paypalToken() {
	const id = process.env.PAYPAL_CLIENT_ID;
	const secret = process.env.PAYPAL_CLIENT_SECRET;
	if (!id || !secret) throw new Error('PayPal is not configured on the server (PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET).');
	const resp = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
		method: 'POST',
		headers: {
			Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
			'Content-Type': 'application/x-www-form-urlencoded'
		},
		body: 'grant_type=client_credentials'
	});
	const json = await resp.json().catch(() => ({}));
	if (!resp.ok || !json.access_token) throw new Error('Could not sign in to PayPal: ' + (json.error_description || resp.status));
	return json.access_token;
}

async function paypalApi(path, token, opts) {
	const resp = await fetch(`${PAYPAL_API}${path}`, {
		method: (opts && opts.method) || 'GET',
		headers: Object.assign({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, opts && opts.headers),
		body: opts && opts.body ? JSON.stringify(opts.body) : undefined
	});
	const json = await resp.json().catch(() => ({}));
	return { ok: resp.ok, status: resp.status, json };
}

async function fetchOrder(orderId, token) {
	const r = await paypalApi(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, token);
	if (!r.ok) throw new Error('PayPal order lookup failed: ' + (r.json.message || r.status));
	return r.json;
}

// custom_id is "product", or "product|discount-id|sig" for an order this server made with a valid code
// ("product|id1+id2|sig" for stacked codes). The sig means an order made elsewhere with the browser SDK
// can't claim a discount.
function discountSig(product, discountId) {
	return crypto.createHmac('sha256', process.env.PAYPAL_CLIENT_SECRET || '').update(`discount:${product}|${discountId}`).digest('hex').slice(0, 20);
}

function parseCustomId(customId) {
	const [productPart, discountId, sig] = String(customId || '').split('|');
	const product = normalizeProduct(productPart);
	if (!product) return { product: null };
	if (!discountId) return { product, discounts: [] };
	const discounts = discountsByIds(discountId, product);
	const sigOk = !!sig && !!process.env.PAYPAL_CLIENT_SECRET && sig === discountSig(product, discountId);
	return { product, discounts: discounts && sigOk ? discounts : [], badDiscount: !discounts || !sigOk };
}

async function quote(body) {
	const product = normalizeProduct(body.product);
	if (!product || !PRODUCTS[product].price) return { status: 400, json: { ok: false, error: 'Unknown product' } };
	const found = findDiscounts(body.codes || body.code, product, PRODUCTS[product].name);
	if (found.error) return { status: 400, json: { ok: false, error: found.error } };
	const discounts = found.discounts;
	let email;
	for (const discount of discounts) {
		if (discount.trialsBefore) {
			if (email === undefined) email = (body.linkCode ? await linkEmailForPurchase(body.linkCode, product) : null) || await emailFromAccessToken(body.accessToken);
			const refusal = await discountRefusal(discount, product, email, trialStartedBefore);
			if (refusal) return { status: 400, json: { ok: false, error: refusal } };
		}
		if (discount.singleUse) {
			try {
				if (await discountRedemption(discount.id)) return { status: 400, json: { ok: false, error: `The ${discount.label} code has already been used. It works for one purchase only.` } };
			} catch (err) {
				return { status: 503, json: { ok: false, error: err.message } };
			}
		}
	}
	const price = priceFor(product, discounts);
	const list = Number(PRODUCTS[product].price);
	return { status: 200, product, discounts, json: {
		ok: true, product, listPrice: PRODUCTS[product].price, price,
		percent: discounts.length ? Math.round((1 - Number(price) / list) * 100) : 0,
		label: discounts.length ? discounts.map(d => `${d.label} ${d.percent}%`).join(' + ') : null,
		discounts: discounts.map(d => ({ label: d.label, percent: d.percent, stackable: !!d.stackable }))
	} };
}

// Same order, same key: a repeated request returns the key the order already has
function orderLicenseKey(orderId) {
	const h = crypto.createHmac('sha256', process.env.PAYPAL_CLIENT_SECRET || '').update('paypal-order:' + orderId).digest('hex');
	return `${h.slice(0, 16)}-${h.slice(16, 24)}`;
}

module.exports = async function handler(req, res) {
	// The pages load the PayPal button with this client id, so the button and the server always use
	// the same PayPal app (live, or sandbox with PAYPAL_ENV=sandbox). A client id is public.
	if (req.method === 'GET') {
		res.setHeader('Cache-Control', 'public, max-age=60');
		const clientId = process.env.PAYPAL_CLIENT_ID || '';
		if (!clientId) return res.status(503).json({ ok: false, error: 'PayPal is not configured on the server' });
		// ?check=1 signs in to PayPal with the server's id and secret, to see if they belong together
		if (req.query && req.query.check) {
			res.setHeader('Cache-Control', 'no-store');
			try {
				await paypalToken();
				return res.status(200).json({ ok: true, signIn: 'ok', sandbox: process.env.PAYPAL_ENV === 'sandbox' });
			} catch (err) {
				return res.status(200).json({ ok: false, signIn: 'failed', error: err.message, sandbox: process.env.PAYPAL_ENV === 'sandbox' });
			}
		}
		return res.status(200).json({ ok: true, clientId, sandbox: process.env.PAYPAL_ENV === 'sandbox' });
	}
	if (req.method !== 'POST') {
		res.setHeader('Allow', ['GET', 'POST']);
		return res.status(405).json({ ok: false, error: 'Method not allowed' });
	}

	const body = req.body || {};

	if (body.action === 'quote' || body.action === 'create') {
		const q = await quote(body);
		if (q.status !== 200 || body.action === 'quote') return res.status(q.status).json(q.json);
		const ids = q.discounts.map(d => d.id).join('+');
		try {
			const token = await paypalToken();
			const r = await paypalApi('/v2/checkout/orders', token, { method: 'POST', body: {
				intent: 'CAPTURE',
				// A download: no shipping address on PayPal's page or card form
				application_context: { shipping_preference: 'NO_SHIPPING', brand_name: 'Cool Reaper Scripts' },
				purchase_units: [{
					amount: { currency_code: 'USD', value: q.json.price },
					description: `${PRODUCTS[q.product].name} for REAPER - License with 2 years of updates` + (q.discounts.length ? ` (${q.json.label} off)` : ''),
					custom_id: q.product + (q.discounts.length ? `|${ids}|${discountSig(q.product, ids)}` : '')
				}]
			} });
			if (!r.ok || !r.json.id) throw new Error('PayPal could not create the order: ' + (r.json.message || r.status));
			return res.status(200).json({ ok: true, id: r.json.id, price: q.json.price });
		} catch (err) {
			console.error('PayPal create failed:', err);
			return res.status(502).json({ ok: false, error: err.message || 'Could not start the PayPal order' });
		}
	}

	const orderId = String(body.orderId || body.id || '').trim();
	if (!/^[A-Z0-9-]{6,64}$/i.test(orderId)) {
		return res.status(400).json({ ok: false, error: 'Missing PayPal order id' });
	}

	let order;
	try {
		const token = await paypalToken();
		order = await fetchOrder(orderId, token);
		// Orders the server created are approved in the browser and captured here
		if (order.status === 'APPROVED') {
			// Validate the order before claiming a discount or capturing payment.
			const unit = order.purchase_units?.[0] || {};
			const check = parseCustomId(unit.custom_id);
			if (!check.product) return res.status(400).json({ ok: false, error: 'Unknown product' });
			if (check.badDiscount) return res.status(400).json({ ok: false, error: 'The discount on this order is not valid' });
			const amount = unit.amount?.value;
			const currency = unit.amount?.currency_code;
			const price = PRODUCTS[check.product].price && priceFor(check.product, check.discounts);
			if (currency !== 'USD' || !price || !Number.isFinite(Number(amount)) || Number(amount) + 1e-9 < Number(price)) {
				return res.status(402).json({ ok: false, error: `The amount of this order doesn't match the ${PRODUCTS[check.product].name} price` });
			}
			// A one-time code is taken for this order before the money moves, so two orders can't both use it
			const pre = parseCustomId(order.purchase_units?.[0]?.custom_id);
			const once = (pre.discounts || []).filter(d => d.singleUse);
			const claimed = [];
			for (const d of once) {
				if (!await claimDiscount(d.id, orderId, normalizeEmail(order.payer?.email_address), pre.product)) {
					for (const c of claimed) await releaseDiscount(c.id, orderId);
					return res.status(409).json({ ok: false, error: `The ${d.label} code was just used for another purchase, so this payment was not taken. Remove the code and try again.` });
				}
				claimed.push(d);
			}
			const cap = await paypalApi(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, token, {
				method: 'POST', body: {}, headers: { 'PayPal-Request-Id': 'capture-' + orderId }
			});
			if (!cap.ok && cap.json.details?.[0]?.issue !== 'ORDER_ALREADY_CAPTURED') {
				for (const c of claimed) await releaseDiscount(c.id, orderId);
				return res.status(402).json({ ok: false, error: 'PayPal could not take the payment: ' + (cap.json.details?.[0]?.description || cap.json.message || cap.status) });
			}
			order = await fetchOrder(orderId, token);
		}
	} catch (err) {
		console.error('PayPal verification failed:', err);
		return res.status(502).json({ ok: false, error: err.message || 'Could not check the order with PayPal' });
	}

	const unit = order.purchase_units?.[0] || {};
	const capture = unit.payments?.captures?.[0];
	if (order.status !== 'COMPLETED' || !capture || capture.status !== 'COMPLETED') {
		return res.status(402).json({ ok: false, error: 'This order has not been paid' });
	}

	// Which script was bought, and with which discount (the order's custom_id); none = Vertical FX List
	const { product, discounts, badDiscount } = parseCustomId(unit.custom_id);
	if (!product) {
		return res.status(400).json({ ok: false, error: 'Unknown product' });
	}
	if (badDiscount) {
		return res.status(400).json({ ok: false, error: 'The discount on this order is not valid' });
	}
	const productName = PRODUCTS[product].name;

	const amount = capture.amount?.value || unit.amount?.value;
	const currency = capture.amount?.currency_code || unit.amount?.currency_code;
	const price = PRODUCTS[product].price && priceFor(product, discounts);
	if (currency !== 'USD' || !price || Number(amount) + 1e-9 < Number(price)) {
		console.error('PayPal amount mismatch:', { orderId, product, amount, currency, price });
		return res.status(402).json({ ok: false, error: `The amount paid doesn't match the ${productName} price` });
	}

	// Where the key goes: the account a waiting script signed in with (the buyer came from the
	// script's /link page, which passes its code along), else the buyer's site account when signed
	// in, else the email they gave PayPal. The link's email was set from a verified sign-in, so a
	// purchase made in another browser, or signed out, still reaches the script that is waiting.
	const checkoutEmail = normalizeEmail(order.payer?.email_address);
	const linkEmail = body.linkCode ? await linkEmailForPurchase(body.linkCode, product) : null;
	const accountEmail = await emailFromAccessToken(body.accessToken);
	let payerEmail = linkEmail || accountEmail || checkoutEmail;
	let emailSource = linkEmail ? 'link' : accountEmail ? 'account' : 'checkout';
	if (!payerEmail) {
		return res.status(400).json({ ok: false, error: 'PayPal did not return the buyer email' });
	}
	const payerName = order.payer?.name ? `${order.payer.name.given_name || ''} ${order.payer.name.surname || ''}`.trim() : '';

	let licenseResult;
	try {
		licenseResult = await issuePurchaseLicense(payerEmail, orderLicenseKey(orderId), product);
		if (!licenseResult.ok) {
			return res.status(400).json({ ok: false, error: licenseResult.error || 'Unable to issue license' });
		}
	} catch (err) {
		return res.status(500).json({ ok: false, error: err.message || 'License activation failed' });
	}

	// A repeated request for the same order gets the same key back, without a second email
	if (licenseResult.existing) {
		if (licenseResult.email && licenseResult.email !== payerEmail) {
			payerEmail = licenseResult.email;
			emailSource = payerEmail === checkoutEmail ? 'checkout' : 'account';
		}
		return res.status(200).json({
			ok: true, orderId, email: payerEmail, emailSource, product,
			licenseKey: licenseResult.licenseKey, status: licenseResult.status, expiresAt: licenseResult.expiresAt || null,
			updatesUntil: licenseResult.updatesUntil || null, renewed: !!licenseResult.renewed,
			emailSent: false, emailError: null
		});
	}

	// Email the key. It's also on the page and found by signing in, so a failed email doesn't stop anything.
	const mail = buildPurchaseEmail({
		productName, product, licenseKey: licenseResult.licenseKey, email: payerEmail, payerName, orderId,
		updatesUntil: licenseResult.updatesUntil, renewed: !!licenseResult.renewed
	});
	const sent = await sendEmail({ to: payerEmail, subject: mail.subject, html: mail.html, text: mail.text });
	const emailSent = sent.ok;
	const emailError = sent.ok ? null : (sent.setup ? 'The email could not be sent.' : sent.error);
	if (!sent.ok) console.error('Purchase email not sent:', { orderId, to: payerEmail, error: sent.error });

	return res.status(200).json({
		ok: true,
		orderId: orderId || null,
		email: payerEmail,
		emailSource,
		product,
		licenseKey: licenseResult.licenseKey,
		status: licenseResult.status,
		expiresAt: licenseResult.expiresAt || null,
		updatesUntil: licenseResult.updatesUntil || null,
		renewed: !!licenseResult.renewed,
		emailSent,
		emailError: emailError || null
	});
};
