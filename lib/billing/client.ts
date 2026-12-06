import "server-only";
import Stripe from "stripe";
import { env } from "@/lib/env";

export function stripe(): Stripe | null {
  const key = env().STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}
