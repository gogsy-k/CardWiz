/*
 * CardWiz payment client — talks to the SAME backend as the extension.
 * Flow: POST /payment/subscribe -> Razorpay-hosted shortUrl (user pays there) ->
 * poll POST /payment/verify-subscription until the mandate is authenticated/active.
 * No card data ever touches us — payment happens entirely on Razorpay's page.
 */
import { authedFetch } from "@/lib/auth";

export type PaidTier = "premium" | "pro";
export type SubscribeResult = { shortUrl: string; plan: string; tier: PaidTier; trialDays: number };
export type VerifyResult = { status: "none" | "pending" | "active"; plan: "free" | "premium" | "pro" };

/** Create a Razorpay subscription (monthly/yearly, premium/pro) and get the hosted pay URL. */
export async function startSubscription(
  period: "monthly" | "yearly",
  tier: PaidTier = "premium",
): Promise<SubscribeResult> {
  const res = await authedFetch("/payment/subscribe", {
    method: "POST",
    body: JSON.stringify({ plan: period, tier }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || `Subscription start failed (${res.status})`);
  }
  return res.json();
}

/** Poll: has the subscription been authorized (card saved / charging)? */
export async function verifySubscription(): Promise<VerifyResult> {
  const res = await authedFetch("/payment/verify-subscription", { method: "POST" });
  if (!res.ok) throw new Error(`Verify failed (${res.status})`);
  return res.json();
}

/* ---- Founders' offer: Premium for ₹99 a year (renews yearly), first 500 people ---- */
export type FounderStatus = { price: number; period?: "yearly"; seatsTotal: number; seatsLeft: number; endsAt: string; open: boolean };

/** Public: price, seats left, end date. Returns null if the backend can't be reached. */
export async function getFounderStatus(): Promise<FounderStatus | null> {
  try {
    const { BACKEND_URL } = await import("@/lib/api");
    const res = await fetch(`${BACKEND_URL}/payment/founder`);
    if (!res.ok) return null;
    return (await res.json()) as FounderStatus;
  } catch {
    return null;
  }
}

/** Create the ₹99-a-year Razorpay subscription (signed-in users only). */
export async function startFounderPayment(): Promise<{ shortUrl: string; amount: number; seatsLeft: number; period?: string }> {
  const res = await authedFetch("/payment/founder", { method: "POST" });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || `Payment start failed (${res.status})`);
  }
  return res.json();
}

/** Poll: has the one-time payment gone through? */
export async function verifyPayment(): Promise<{ status: "none" | "pending" | "paid"; plan: string; kind?: string }> {
  const res = await authedFetch("/payment/verify", { method: "POST" });
  if (!res.ok) throw new Error(`Verify failed (${res.status})`);
  return res.json();
}
