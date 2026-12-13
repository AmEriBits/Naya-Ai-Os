import { createClient } from "@supabase/supabase-js";
import { firebaseAuth } from "@/app/lib/firebase";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && publishableKey);
export const supabase = isConfigured
  ? createClient(url!, publishableKey!, {
      accessToken: async () =>
        (await firebaseAuth?.currentUser?.getIdToken()) ?? null,
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

export type ShoppingRequest = {
  request_id: string;
  title: string;
  status: string;
  budget_limit: number | null;
  created_at: string;
  request_items?: {
    request_item_id: string;
    item_name: string;
    quantity: number;
    unit: string;
    preferred_brand: string | null;
  }[];
};

export type OrderPaymentMethod =
  | "goshop_pay_now"
  | "goshop_flex_month_end"
  | "goshop_group_buying";

export type Quote = {
  quote_id: string;
  request_id: string;
  total_amount: number;
  currency: string;
  delivery_estimate: string | null;
  expires_at: string | null;
  status: string;
  rejection_reason?: string | null;
  agent_profiles?: {
    agent_id?: string;
    business_name: string;
    rating_average: number | null;
    service_area: string | null;
  };
  shopping_requests?: { title: string };
  quote_items?: {
    item_name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    availability: string;
    proposed_substitution: string | null;
  }[];
};
