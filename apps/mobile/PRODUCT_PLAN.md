# GoShop mobile product plan

## Product shape

Keep the **NAYA Customer App household-only**. Household members sign in to the household experience. Vendor and rider users enter their own role-specific experiences from the sign-in routes; the existing admin demo remains on its separate admin entry point. Do not show a workspace switcher inside the household app.

## Household workspace

Persistent bottom navigation: **Home · Shop · Orders · Credit · More**.

| Tab | Feature areas | First-screen purpose |
| --- | --- | --- |
| Home | Household, MarketMate AI, notifications | Household snapshot, assistant entry, quick actions, active request |
| Shop | Shopping, marketplace | Discover products, search and filter, start a list, compare local offers |
| Orders | Shopping, delivery, notifications | Review saved lists, quotes, payment state, and order progress |
| Credit | Payments, credit | Explain Pay now, Flex / Pay Month End, and Group buying; show approved availability and repayments only when a provider is connected |
| More | Household, payments, notifications | Members, profiles, preferences, addresses, wallet, payment history, and settings |

MarketMate AI should draft and explain suggestions. The household reviews and approves lists, vendor choice, payment method, and order actions.

## Separate MarketMate Concierge experience

Vendor navigation should prioritize **Home · Orders · Stock · Prices · More**. The main loop is receive a household request, confirm stock and prices, send or revise a quote, prepare an accepted order, and hand it off for delivery. Vendor inventory and quoted prices must remain attributable to the vendor and timestamped.

## Separate MarketMate Rider experience

Rider navigation should prioritize **Home · Deliveries · Map · Earnings · More**. The main loop is accept an eligible assignment, view pickup and drop-off details, send location/status updates, and record proof of delivery. Location access should be requested only while it is needed for an active assignment.

## Delivery plan

1. **Household prototype:** GoShop branded shell, five-tab navigation, product discovery, editable basket preview, requests and lists, household settings, MarketMate AI entry, payment choices, and honest Flex eligibility messaging. This is the current step.
2. **Household connected beta:** Authentication, household membership, real catalog/search, vendor quotes, orders, notifications, and delivery status through the shared API.
3. **Vendor operations:** Separate vendor sign-in and workspace, order queue, quote actions, inventory and price management, fulfillment state, and handoff.
4. **Rider operations:** Separate rider sign-in and workspace, assignment acceptance, maps/navigation, live location updates, delivery proof, and earnings records.
5. **Financial and launch integrations:** Payment provider, credit partner and affordability rules, repayment ledger, delivery partner, permissions, support, and operational monitoring.

## Product integrity rules

- A plan tier may set a proposed maximum Flex ceiling; it does not establish creditworthiness or guarantee access.
- Show an actual credit limit only after a credit partner's assessment and approval. Show repayment amounts and dates before the household accepts.
- Never label a payment as complete until provider confirmation arrives.
- Separate demo/sample records from real orders, prices, payment history, rider location, and delivery status.
- Keep the interface calm, high-contrast, and touch-friendly. Use GoShop's cream, evergreen, and warm gold palette; support reduced motion and readable text sizing.
