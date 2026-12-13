export const money = (amount: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

export const paymentMethodLabel: Record<string, string> = {
  goshop_pay_now: "GoShop Pay now",
  goshop_flex_month_end: "GoShop Flex / Pay Month End",
  goshop_group_buying: "GoShop Group buying",
};

export const statusLabel: Record<string, string> = {
  draft: "Draft",
  published: "Finding a vendor",
  quoted: "Quotes received",
  accepted: "Vendor selected",
  awaiting_payment: "Choose payment method",
  confirmed: "Confirmed",
  shopping: "Shopping in progress",
  awaiting_customer_approval: "Needs your approval",
  ready_for_handoff: "Ready for handoff",
  out_for_delivery: "On the way",
  delivered: "Delivered",
  completed: "Completed",
  disputed: "Under review",
  resolved: "Dispute resolved",
};
