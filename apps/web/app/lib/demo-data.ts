import type { LocalStore } from "@/app/types";

export function createDemoLocalStore(): LocalStore {
  const now = Date.now();
  const hoursFromNow = (hours: number) =>
    new Date(now + hours * 60 * 60 * 1000).toISOString();

  return {
    household: {
      name: "The Adeyemi Household",
      address: "14 Harmony Street, Wuse 2, Abuja",
      serviceArea: "Wuse 2",
      familySize: 4,
    },
    vendors: [
      {
        agent_id: "demo-vendor-green-basket",
        user_id: "demo-vendor-green-basket",
        business_name: "Green Basket Market",
        agent_type: "Fresh produce",
        service_area: "Wuse 2",
        verification_status: "verified",
        created_at: new Date(now - 60 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        agent_id: "demo-vendor-daily-cart",
        user_id: "demo-vendor-daily-cart",
        business_name: "Daily Cart",
        agent_type: "Groceries",
        service_area: "Wuse 2",
        verification_status: "verified",
        created_at: new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
    requests: [
      {
        request_id: "demo-request-weekly",
        title: "Weekly household groceries",
        status: "quoted",
        budget_limit: 85000,
        created_at: new Date(now - 45 * 60 * 1000).toISOString(),
        request_items: [
          {
            request_item_id: "demo-item-rice",
            item_name: "Rice",
            quantity: 10,
            unit: "kg",
            preferred_brand: "Mama Gold",
          },
          {
            request_item_id: "demo-item-tomatoes",
            item_name: "Fresh tomatoes",
            quantity: 4,
            unit: "kg",
            preferred_brand: null,
          },
          {
            request_item_id: "demo-item-oil",
            item_name: "Vegetable oil",
            quantity: 5,
            unit: "litre",
            preferred_brand: null,
          },
        ],
      },
      {
        request_id: "demo-request-breakfast",
        title: "Breakfast essentials",
        status: "published",
        budget_limit: 22000,
        created_at: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
        request_items: [
          {
            request_item_id: "demo-item-bread",
            item_name: "Bread",
            quantity: 4,
            unit: "loaf",
            preferred_brand: null,
          },
          {
            request_item_id: "demo-item-eggs",
            item_name: "Eggs",
            quantity: 30,
            unit: "piece",
            preferred_brand: null,
          },
        ],
      },
    ],
    quotes: [
      {
        quote_id: "demo-quote-green-basket",
        request_id: "demo-request-weekly",
        total_amount: 62900,
        currency: "NGN",
        delivery_estimate: hoursFromNow(3),
        expires_at: hoursFromNow(2),
        status: "submitted",
        agent_profiles: {
          agent_id: "demo-vendor-green-basket",
          business_name: "Green Basket Market",
          rating_average: null,
          service_area: "Wuse 2",
        },
        shopping_requests: { title: "Weekly household groceries" },
        quote_items: [
          {
            item_name: "Rice",
            quantity: 10,
            unit: "kg",
            unit_price: 4200,
            availability: "available",
            proposed_substitution: null,
          },
          {
            item_name: "Fresh tomatoes",
            quantity: 4,
            unit: "kg",
            unit_price: 2600,
            availability: "available",
            proposed_substitution: null,
          },
          {
            item_name: "Vegetable oil",
            quantity: 5,
            unit: "litre",
            unit_price: 2100,
            availability: "available",
            proposed_substitution: null,
          },
        ],
      },
      {
        quote_id: "demo-quote-daily-cart",
        request_id: "demo-request-weekly",
        total_amount: 66200,
        currency: "NGN",
        delivery_estimate: hoursFromNow(4),
        expires_at: hoursFromNow(3),
        status: "submitted",
        agent_profiles: {
          agent_id: "demo-vendor-daily-cart",
          business_name: "Daily Cart",
          rating_average: null,
          service_area: "Wuse 2",
        },
        shopping_requests: { title: "Weekly household groceries" },
        quote_items: [
          {
            item_name: "Rice",
            quantity: 10,
            unit: "kg",
            unit_price: 4400,
            availability: "available",
            proposed_substitution: null,
          },
          {
            item_name: "Fresh tomatoes",
            quantity: 4,
            unit: "kg",
            unit_price: 2800,
            availability: "partial",
            proposed_substitution: "Roma tomatoes",
          },
          {
            item_name: "Vegetable oil",
            quantity: 5,
            unit: "litre",
            unit_price: 2200,
            availability: "available",
            proposed_substitution: null,
          },
        ],
      },
    ],
    orders: [
      {
        order_id: "demo-order-pantry",
        status: "awaiting_payment",
        total_amount: 34200,
        currency: "NGN",
        created_at: new Date(now - 18 * 60 * 60 * 1000).toISOString(),
        quotes: {
          agent_profiles: {
            business_name: "Green Basket Market",
          },
        },
        order_events: [
          {
            event_type: "order_accepted",
            occurred_at: new Date(now - 18 * 60 * 60 * 1000).toISOString(),
            note: "Demo quote accepted",
          },
        ],
      },
    ],
    disputes: [],
  };
}
