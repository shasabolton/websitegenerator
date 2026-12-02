# Stripe checkout worker

Creates Stripe Checkout sessions for the cart page and emails the shop owner when an order is paid.

- The cart calculates the order in AUD, including postage, discounts and import charges, and sends those amounts here. The worker creates the Stripe session from that payload. It does not reload `productData.json`, `shippingRates.json` or `discountCodes.json`.
- **Ship-to check**: Stripe only lets the buyer enter a shipping address in the countries that match the cart's "Ship to" choice (Australia / New Zealand / Germany / other EU members / United Kingdom / everything else). United Kingdom covers England, Scotland, Wales and Northern Ireland through Stripe's GB country code. Pickup has no postage and does not collect a shipping address.
- **Email**: the cart email is pre-filled and locked on the Stripe page; phone number is collected.
- **Import charges** are calculated on the cart from `importCharges` in `shippingRates.json`. Foreign-currency duty, handling and postal fees convert with the live display rate, or 1 AUD per unit when that rate is missing. Changing that list does not need a worker deploy.
- **Order email** (via Resend): order reference, customer name/email/phone, shipping address, ship-to selection + country check, items with SKU and options, discount, postage, import charges, total, payment method and a link to the payment in Stripe.
- Payment methods come from the Stripe Dashboard (Settings → Payment methods): cards, Apple Pay, Google Pay, Link, Afterpay, Zip etc. No code change needed to turn them on or off.

## Setup

1. Create a Stripe account and get your secret key (Developers → API keys). Use the `sk_test_...` key first.
2. From this folder:
   ```bash
   npx wrangler login
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler secret put RESEND_API_KEY
   npx wrangler deploy
   ```
   The worker URL will be `https://contraptioncart-checkout.contraptioncart.workers.dev`.
3. In Stripe → Developers → Webhooks → Add endpoint:
   - URL: `https://contraptioncart-checkout.contraptioncart.workers.dev/api/checkout/webhook`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`
   - Copy the signing secret, then `npx wrangler secret put STRIPE_WEBHOOK_SECRET`
4. In Stripe → Settings → Payment methods, turn on Apple Pay, Google Pay and any others you want. For Apple Pay, Stripe hosts the checkout page so no domain verification is needed.
5. Make sure `checkout.apiBase` in `shared-assets/config/shopData.json` points at `/api/checkout` on this worker, then republish the site.
6. Test with card `4242 4242 4242 4242`, then repeat steps 2–3 with live keys (live mode has its own webhook and signing secret).

## Endpoints

- `POST /api/checkout/session` — `{ items: [{ sku, lineId, quantity }], shipTo, email, discountCode }` → `{ url }`
- `GET /api/checkout/session?id=cs_...` — status/total for the cart success message (no personal data)
- `POST /api/checkout/webhook` — Stripe webhook (signature verified)
