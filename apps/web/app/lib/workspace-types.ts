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

export type AdminAccount = {
  uid: string;
  email: string | null;
  displayName: string | null;
  disabled: boolean;
  emailVerified: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
};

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
