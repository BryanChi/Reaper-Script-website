// Discount codes for the PayPal checkout. Only a SHA-256 of each code is stored here, so the code
// itself isn't readable from the repo. A code is matched in upper case with spaces and dashes removed
// ("Early-Testers" = "EARLYTESTERS"). To add one: node -e "console.log(require('crypto').createHash('sha256').update('YOURCODE').digest('hex'))"
const crypto = require('crypto');
const PRODUCTS = require('./products');

const DISCOUNTS = [
	{
		id: 'early-testers',
		label: 'Early testers',
		hash: '62c564a13404c3adcfc7b6e7615209ecb37422be9f0f210566dc845f4f2535b6', // EARLYTESTERS
		percent: 40,
		products: null, // null = every product
		// Promotion ended 2026-12-12 (bryan): the code now works only for an email that had a free trial
		// of the product (or of one whose license it takes) started before this time
		trialsBefore: '2026-12-12T12:06:16Z'
	},
	{
		id: 'launch20',
		label: 'Launch offer',
		hash: 'a89336d2c5389b6a44d78fe6418cb98953693da633a179f487df8e9a40c258ea', // the FXD launch ads code
		percent: 20,
		products: ['fx-devices']
	},
	{
		// bryan 2026-12-13: one-time 15% off FX Devices that stacks with any other code
		id: 'fxd15-once-1',
		label: 'One-time code',
		hash: '72f914e7fda9bb8a84c7abbc2cc35821d0e2cf73903325104ef38d40e687a98f',
		percent: 15,
		products: ['fx-devices'],
		stackable: true, // combines with one other code: 15% off the already discounted price
		singleUse: true // one paid order only (Supabase discount_redemptions)
	}
];

// Several codes can be typed at once, separated by "," "+" ";" or "&"
const MAX_CODES = 3;
function splitCodes(input) {
	const list = Array.isArray(input) ? input : String(input || '').split(/[,+;&]/);
	return list.map(c => String(c || '').trim()).filter(Boolean);
}

function normalizeCode(code) {
	return String(code || '').toUpperCase().replace(/[\s-]+/g, '');
}

function findDiscount(code, product) {
	const c = normalizeCode(code);
	if (!c) return null;
	const h = crypto.createHash('sha256').update(c).digest('hex');
	const d = DISCOUNTS.find(x => x.hash === h);
	if (!d || (d.products && !d.products.includes(product))) return null;
	return d;
}

function discountById(id, product) {
	const d = DISCOUNTS.find(x => x.id === id);
	if (!d || (d.products && !d.products.includes(product))) return null;
	return d;
}

// Every code typed for a product: { discounts } (none for no code), or { error }. At most one code that
// isn't stackable; stackable ones go on top of it.
function findDiscounts(input, product, productName) {
	const codes = splitCodes(input);
	if (codes.length > MAX_CODES) return { error: `At most ${MAX_CODES} codes at once` };
	const discounts = [];
	for (const c of codes) {
		const d = findDiscount(c, product);
		if (!d) return { error: `That code isn't valid for ${productName || product}` + (codes.length > 1 ? ` (${c})` : '') };
		if (!discounts.includes(d)) discounts.push(d);
	}
	const plain = discounts.filter(d => !d.stackable);
	if (plain.length > 1) return { error: `${plain.map(d => d.label).join(' and ')} can't be used together. Pick one of them.` };
	return { discounts };
}

function discountsByIds(ids, product) {
	const list = String(ids || '').split('+').filter(Boolean).map(id => discountById(id, product));
	return list.every(Boolean) ? list : null;
}

// The USD amount a product costs with optional discounts, as PayPal wants it ("55.80"). Stacked codes
// multiply: 40% then 15% = 0.60 x 0.85 = 49% off.
function priceFor(product, discounts) {
	const list = Number(PRODUCTS[product].price);
	const ds = Array.isArray(discounts) ? discounts : discounts ? [discounts] : [];
	const factor = ds.reduce((f, d) => f * (100 - d.percent) / 100, 1);
	return (Math.round(list * factor * 100) / 100).toFixed(2);
}

// A discount kept only for earlier trial users (trialsBefore): whether this email may use it. hadTrialBefore
// is store.trialStartedBefore. Returns null when it may, else the reason to show the buyer.
async function discountRefusal(discount, product, email, hadTrialBefore) {
	if (!discount || !discount.trialsBefore) return null;
	const cutoff = new Date(discount.trialsBefore).getTime();
	const when = new Date(cutoff).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
	const ended = `The ${discount.label} offer has ended. It still works for people who started a free trial before ${when}`;
	if (!email) return `${ended}: sign in on this site (or buy from REAPER's sign-in page) with the email your trial uses.`;
	if (await hadTrialBefore(email, product, cutoff)) return null;
	return `${ended}, and ${email} has no trial from before then.`;
}

module.exports = { findDiscount, findDiscounts, discountById, discountsByIds, priceFor, discountRefusal };
