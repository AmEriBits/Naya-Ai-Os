"use client";

import { Check, CreditCard, Users, Wallet } from "lucide-react";
import type { OrderPaymentMethod } from "@/app/lib/workspace-types";

const options: {
  id: OrderPaymentMethod;
  title: string;
  detail: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: "goshop_pay_now",
    title: "GoShop Pay now",
    detail: "Pay the order total now",
    icon: CreditCard,
  },
  {
    id: "goshop_flex_month_end",
    title: "GoShop Flex / Pay Month End",
    detail: "Choose an available pay-later option",
    icon: Wallet,
  },
  {
    id: "goshop_group_buying",
    title: "GoShop Group buying",
    detail: "Join a shared household purchase",
    icon: Users,
  },
];

export default function OrderPaymentMethodChooser({
  orderId,
  selected,
  busy,
  onSelect,
}: {
  orderId: string;
  selected?: OrderPaymentMethod | null;
  busy: boolean;
  onSelect: (orderId: string, method: OrderPaymentMethod) => void;
}) {
  return (
    <section
      className="order-payment-methods"
      aria-label="Choose a payment method"
    >
      <div className="order-payment-heading">
        <div>
          <span className="eyebrow">PAYMENT OPTIONS</span>
          <strong>
            {selected ? "Your selected method" : "How would you like to pay?"}
          </strong>
        </div>
        {selected && (
          <span className="order-payment-saved">
            <Check size={13} /> Saved
          </span>
        )}
      </div>
      <div className="order-payment-options">
        {options.map(({ id, title, detail, icon: Icon }) => (
          <button
            className={`order-payment-option${selected === id ? " is-selected" : ""}`}
            key={id}
            type="button"
            aria-pressed={selected === id}
            disabled={busy}
            onClick={() => onSelect(orderId, id)}
          >
            <span className="order-payment-option-icon">
              <Icon size={17} />
            </span>
            <span className="order-payment-option-copy">
              <strong>{title}</strong>
              <small>{detail}</small>
            </span>
            {selected === id && (
              <Check className="order-payment-option-check" size={16} />
            )}
          </button>
        ))}
      </div>
      <p className="order-payment-note">
        Your choice is saved for this order. Payment must be confirmed before
        shopping starts.
      </p>
      <small className="order-payment-eligibility">
        Flex / Pay Month End depends on eligibility. Group buying depends on an
        available group.
      </small>
    </section>
  );
}
