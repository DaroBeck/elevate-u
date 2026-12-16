# Payments (Stripe)

Memberships are sold with Stripe Checkout and managed in Stripe's billing
portal. Nothing is on sale until **all** of these are set in Vercel and the
site is redeployed:

| Variable | What it is |
| --- | --- |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_…` while testing, `sk_live_…` to go live) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the webhook below (`whsec_…`) |
| `STRIPE_PRICE_NOVICE_MONTHLY` / `_YEARLY` | Silver prices (£6/month, £60/year) |
| `STRIPE_PRICE_MASTER_MONTHLY` / `_YEARLY` | Gold prices (£10/month, £100/year) |
| `STRIPE_PRICE_SEASON_PASS` | One-off £30 Exam Season Pass |
| `NEXT_PUBLIC_APP_URL` | e.g. `https://elevateu.app`, for Stripe's return links |
| `PAYMENTS_ENABLED` | `true` to put plans on sale; anything else keeps them "planned" |

Clerk must be configured too (plans are stored on the account).

## Stripe setup

1. **Products and prices:** Silver (monthly + yearly recurring), Gold (monthly +
   yearly recurring), Exam Season Pass (one-off). Copy each price id into the
   variables above.
2. **Webhook:** endpoint `https://<site>/api/stripe/webhook`, events
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`. Copy its
   signing secret into `STRIPE_WEBHOOK_SECRET`. Unsigned requests are always
   refused.
3. **Billing portal:** turn on cancelling, updating the card and switching
   between the four Silver/Gold prices.

## How plans are stored

The webhook writes Clerk public metadata; `membershipFromMetadata` in
`src/lib/membership.ts` reads it:

- `membership`: `free` | `novice` (Silver) | `master` (Gold)
- `membershipTrial`: true during the Gold trial
- `goldTrialUsed`: set when an account starts a Gold trial
- `seasonPassEndsAt`: Gold until this time (ms)

## Rules

- **7-day Gold trial:** one per account (and per Stripe customer), card taken
  at checkout, cancel any time before day 7 for no charge. During the trial
  `canDownloadNotes(tier, onTrial)` is false, and PDF links aren't sent to the
  browser (`notesForMember`). Anything new that downloads or exports Gold
  content must check `onTrial` the same way.
- **Exam Season Pass:** sold 1 March – 15 June, Gold until 1 July (UTC).
- One subscription at a time: changes go through the billing portal.

## Testing

Use test-mode keys and `stripe listen --forward-to localhost:3000/api/stripe/webhook`
(the Stripe CLI is a dev dependency). Card `4242 4242 4242 4242` succeeds.
