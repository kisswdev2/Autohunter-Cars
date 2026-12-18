# AutoHunter Car 1.0

UK auction dashboard built with Next.js, TypeScript and Tailwind. Six fictional examples with generated illustrations. Prices, ULEZ tags, sparklines and countdowns are simulations. No bidding, live inventory or auction partnerships. The demo clock starts on first visit and resets after 24 hours.

## Local setup

Use Node 24 and npm 11. No account or environment file is required for the demo.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Use the globe for Romanian. Favourites, saved search rules and language are local to the browser, shared by anyone using that browser. Select a saved rule to restore its filters. Free allows one local rule and Pro allows more. This is a UI limit only.

## Checks

```sh
npm test
npm run build
npm start
# In a second terminal with the production server running
CHROMIUM_PATH=/usr/bin/chromium node smoke.mjs
```

Alternatively install Chromium with npx playwright install chromium and omit CHROMIUM_PATH. The smoke test uses fresh browser contexts at three widths. It writes screenshots to /tmp.

The estimate adds a 12.5% buyer fee and 20% VAT on that fee by default. Edit rates, fixed costs, hammer VAT and benchmark in the calculator. The maximum whole-pound bid divides the remaining budget by the inclusive multiplier and rounds down. Confirm minimum fees, tiered fees, VAT rules, transport and repairs independently. MOT and ULEZ links open official manual checks. No automated verification is implied.

## Optional integrations

Copy .env.example to .env.local and restart. Only NEXT_PUBLIC variables may be exposed in browser code. Never commit keys.

1. In a dedicated Supabase project run supabase/schema.sql once. Configure email magic links and set the Auth Site URL to the exact app origin. Set the public URL, anonymous key and server-only service role key. Both tables deny all browser access via RLS and grants. The server verifies each bearer token with Auth and uses the verified user ID. Assign app_metadata.role = admin via a trusted Supabase administrator to display aggregate counts under Account. Never trust editable user metadata.
2. In Stripe test mode create a GBP recurring price and enable the test customer portal. Set STRIPE_PRICE_ID, STRIPE_SECRET_KEY (sk_test_ only) and APP_URL to the canonical site origin. Pro is read from active subscriptions matching the configured price on sign-in or reload. The checkout return URL does not grant privileges. Test sign-in, checkout, cancellation and reload with a separate test customer before release.
3. Alert previews are local. To test delivery after approval, configure RESEND_API_KEY and ALERT_FROM for a verified sender or TELEGRAM_BOT_TOKEN for a bot. Only after verifying a private chat belongs to the signed-in user, set app_metadata.telegram_chat_id through a trusted admin. Set ENABLE_TEST_ALERTS=true. Explicit test sends use the confirmed account email or that linked chat. Each channel allows one attempt per user per UTC hour including provider failures. No scheduled messages or background monitoring.
4. For a Vercel preview import the GitHub repository, choose Next.js and Node 24, use npm ci and npm run build. Leave variables empty for a guest demo. Configure separate preview credentials and trusted callback origins before enabling integrations. Redeploy after changing public variables.

## Before public launch

Obtain written API/feed and media rights from each source (Wilsons Auctions, RAW2K, John Pye, GovAuctions or other authorised providers). Keep live records separate from demo fixtures. Require source identifiers, timestamps, expiry, fee terms and provenance. Do not scrape. Add authenticated account storage for preferences, enforce plan quotas server-side, schedule deduplicated alerts and support unsubscribe. Validate provider flows, cross-account isolation, abuse controls, billing concurrency, data retention and privacy requirements in staging. No paid or live mode is enabled here.
