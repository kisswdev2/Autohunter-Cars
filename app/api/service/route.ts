import { cars } from "../../model";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
const fail = (status: number) =>
  Response.json({ error: "Unavailable" }, { status });
export async function POST(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return fail(401);
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    SUPABASE_SERVICE_ROLE_KEY: secret,
    STRIPE_SECRET_KEY: key,
    STRIPE_PRICE_ID: price,
    APP_URL: origin,
  } = process.env;
  if (!url || !secret) return fail(503);
  try {
    const db = createClient(url, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
      error,
    } = await db.auth.getUser(token);
    if (error || !user?.email_confirmed_at) return fail(401);
    const { action, channel, ids } = await request.json();
    if (action === "alert") {
      const {
        ENABLE_TEST_ALERTS,
        RESEND_API_KEY,
        ALERT_FROM,
        TELEGRAM_BOT_TOKEN,
      } = process.env;
      if (ENABLE_TEST_ALERTS !== "true") return fail(503);
      if (
        !Array.isArray(ids) ||
        ids.length > cars.length ||
        !["Email", "Telegram"].includes(channel)
      )
        return fail(400);
      const selected = cars.filter((c) => ids.includes(c.id));
      if (!selected.length) return fail(400);
      const email = channel === "Email";
      const chat = user.app_metadata.telegram_chat_id;
      if (
        email
          ? !RESEND_API_KEY || !ALERT_FROM || !user.email
          : !TELEGRAM_BOT_TOKEN || !chat
      )
        return fail(503);
      const attempt = await db
        .from("alert_attempts")
        .insert({
          user_id: user.id,
          channel,
          hour_bucket: Math.floor(Date.now() / 3600000),
        });
      if (attempt.error)
        return fail(attempt.error.code === "23505" ? 429 : 503);
      const text =
        "AutoHunter Car • DEMO ONLY / DOAR DEMO\n" +
        selected
          .map((c) => c.name + " · " + c.city + " · £" + c.bid)
          .join("\n");
      const response = await fetch(
        email
          ? "https://api.resend.com/emails"
          : "https://api.telegram.org/bot" +
              TELEGRAM_BOT_TOKEN +
              "/sendMessage",
        {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(8000),
          headers: {
            "Content-Type": "application/json",
            ...(email ? { Authorization: "Bearer " + RESEND_API_KEY } : {}),
          },
          body: JSON.stringify(
            email
              ? {
                  from: ALERT_FROM,
                  to: [user.email],
                  subject: "AutoHunter Car • Demo",
                  text,
                }
              : { chat_id: chat, text },
          ),
        },
      );
      return response.ok ? Response.json({ sent: true }) : fail(502);
    }
    if (action !== "profile" && action !== "checkout") return fail(400);
    const table = "billing_customers";
    const { data } = await db
      .from(table)
      .select("customer_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .throwOnError();
    let customer = data?.customer_id;
    const stripe =
      key?.startsWith("sk_test_") && price ? new Stripe(key) : null;
    const pro = !!(
      customer &&
      stripe &&
      (
        await stripe.subscriptions.list({
          customer,
          price,
          status: "active",
          limit: 1,
        })
      ).data.length
    );
    if (action === "profile") {
      const admin =
        user.app_metadata.role === "admin"
          ? (
              await db
                .from(table)
                .select("*", { head: true, count: "exact" })
                .throwOnError()
            ).count
          : null;
      return Response.json({ pro, admin });
    }
    if (!stripe || !price || !origin) return fail(503);
    if (!customer) {
      customer = (
        await stripe.customers.create(
          { email: user.email, metadata: { uid: user.id } },
          { idempotencyKey: "customer-" + user.id },
        )
      ).id;
      await db
        .from(table)
        .insert({ user_id: user.id, customer_id: customer })
        .throwOnError();
    }
    const session = pro
      ? await stripe.billingPortal.sessions.create({
          customer,
          return_url: origin,
        })
      : await stripe.checkout.sessions.create(
          {
            customer,
            mode: "subscription",
            line_items: [{ price, quantity: 1 }],
            success_url: origin,
            cancel_url: origin,
          },
          {
            idempotencyKey:
              "checkout-" + user.id + "-" + Math.floor(Date.now() / 1800000),
          },
        );
    return Response.json({ url: session.url });
  } catch {
    return fail(502);
  }
}
