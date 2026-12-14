"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  Check,
  CircleHelp,
  CreditCard,
  FileText,
  Home,
  Leaf,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { money, statusLabel } from "@/app/lib/format";
import type { Quote, ShoppingRequest } from "@/app/lib/workspace-types";
import HouseholdDashboard from "@/components/workspace/household-dashboard";

type Bill = {
  id: string;
  name: string;
  category: string;
  amount: number;
  dueDate: string;
  paid: boolean;
};
type CalendarEvent = { id: string; title: string; date: string; time: string };
type Meal = { id: string; day: string; name: string };
type SavedDocument = { id: string; name: string; addedAt: string };
type HouseholdData = {
  monthlyBudget: number;
  bills: Bill[];
  events: CalendarEvent[];
  meals: Meal[];
  documents: SavedDocument[];
};

const dataKey = "goshop-household-dashboard-v1";
const emptyData = (): HouseholdData => ({
  monthlyBudget: 0,
  bills: [],
  events: [],
  meals: [],
  documents: [],
});

function dateIn(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readData(storageKey: string): HouseholdData {
  const defaults = emptyData();
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
  } catch {
    return defaults;
  }
}

function formatDate(date: string) {
  if (!date) return "No due date";
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function currentMonthOrders(orders: Record<string, any>[]) {
  const now = new Date();
  return orders.filter((order) => {
    const created = new Date(order.created_at);
    return (
      created.getMonth() === now.getMonth() &&
      created.getFullYear() === now.getFullYear()
    );
  });
}

export default function HouseholdWorkspacePages({
  tab,
  setTab,
  loading,
  householdKey,
  householdName,
  requests,
  quotes,
  orders,
  openComposer,
  onUpload,
  onVoice,
  onAccept,
  onReject,
  onPaymentMethod,
  onConfirm,
  onBasketDecision,
  busy,
}: {
  tab: string;
  setTab: (tab: string) => void;
  loading: boolean;
  householdKey: string;
  householdName: string;
  requests: ShoppingRequest[];
  quotes: Quote[];
  orders: Record<string, any>[];
  openComposer: () => void;
  onUpload: () => void;
  onVoice: () => void;
  onAccept: (id: string) => void;
  onReject: (id: string, reason: string) => void;
  onPaymentMethod: (
    orderId: string,
    method: import("@/app/lib/workspace-types").OrderPaymentMethod,
  ) => void;
  onConfirm: (id: string, issue?: string) => void;
  onBasketDecision: (id: string, approve: boolean) => void;
  busy: boolean;
}) {
  const storageKey = `${dataKey}:${householdKey}`;
  const [data, setData] = useState<HouseholdData>(() => readData(storageKey));
  const [billName, setBillName] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billDue, setBillDue] = useState(dateIn(7));
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState(dateIn(3));
  const [eventTime, setEventTime] = useState("12:00");
  const [mealName, setMealName] = useState("");
  const [mealDay, setMealDay] = useState("Monday");
  const [requestFilter, setRequestFilter] = useState("All");

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(data));
  }, [data, storageKey]);

  const monthOrders = useMemo(() => currentMonthOrders(orders), [orders]);
  const spent = monthOrders
    .filter(
      (order) =>
        order.payment_status === "paid" || order.status === "completed",
    )
    .reduce((total, order) => total + Number(order.total_amount || 0), 0);
  const committed = monthOrders
    .filter(
      (order) =>
        order.status === "awaiting_payment" || order.status === "accepted",
    )
    .reduce((total, order) => total + Number(order.total_amount || 0), 0);
  const activeRequests = requests.filter((request) =>
    ["draft", "published", "quoted", "accepted"].includes(request.status),
  );
  const upcomingBills = data.bills
    .filter((bill) => !bill.paid)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const upcomingTotal = upcomingBills.reduce(
    (total, bill) => total + bill.amount,
    0,
  );
  const financialCommitments = upcomingTotal + committed;
  const planName = "Pilot access";

  function updateData(change: Partial<HouseholdData>) {
    setData((current) => ({ ...current, ...change }));
  }

  function addBill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(billAmount);
    if (!billName.trim() || !amount || amount < 0) return;
    updateData({
      bills: [
        ...data.bills,
        {
          id: crypto.randomUUID(),
          name: billName.trim(),
          category: "Household",
          amount,
          dueDate: billDue,
          paid: false,
        },
      ],
    });
    setBillName("");
    setBillAmount("");
  }

  function addEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eventName.trim()) return;
    updateData({
      events: [
        ...data.events,
        {
          id: crypto.randomUUID(),
          title: eventName.trim(),
          date: eventDate,
          time: eventTime,
        },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    });
    setEventName("");
  }

  function addMeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mealName.trim()) return;
    updateData({
      meals: [
        ...data.meals,
        { id: crypto.randomUUID(), day: mealDay, name: mealName.trim() },
      ],
    });
    setMealName("");
  }

  function addDocuments(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    updateData({
      documents: [
        ...data.documents,
        ...files.map((file) => ({
          id: crypto.randomUUID(),
          name: file.name,
          addedAt: new Date().toISOString(),
        })),
      ],
    });
    event.target.value = "";
  }

  if (tab === "Overview") {
    return (
      <>
        <section
          className="household-answers"
          aria-label="Household at a glance"
        >
          <button
            className="household-answer-card"
            onClick={() => setTab("Shopping requests")}
          >
            <span>
              <ShoppingBasket size={17} /> WHAT YOUR HOUSEHOLD NEEDS
            </span>
            <strong>
              {loading
                ? "—"
                : `${activeRequests.length} active request${activeRequests.length === 1 ? "" : "s"}`}
            </strong>
            <small>
              {activeRequests[0]?.title ?? "Create a list to get started"}
            </small>
          </button>
          <button
            className="household-answer-card"
            onClick={() => setTab("Shopping requests")}
          >
            <span>
              <ArrowDownRight size={17} /> SHOPPING STATUS
            </span>
            <strong>
              {loading ? "—" : `${activeRequests.length} in progress`}
            </strong>
            <small>
              {quotes.length} quote{quotes.length === 1 ? "" : "s"} ready to
              review · {orders.length} order{orders.length === 1 ? "" : "s"}
            </small>
          </button>
          <button
            className="household-answer-card"
            onClick={() => setTab("Analytics")}
          >
            <span>
              <Wallet size={17} /> SPENT THIS MONTH
            </span>
            <strong>{money(spent)}</strong>
            <small>Confirmed paid orders only</small>
          </button>
          <button
            className="household-answer-card"
            onClick={() => setTab("Bills & utilities")}
          >
            <span>
              <ReceiptText size={17} /> UPCOMING COMMITMENTS
            </span>
            <strong>{money(financialCommitments)}</strong>
            <small>
              {upcomingBills[0]
                ? `${upcomingBills[0].name} due ${formatDate(upcomingBills[0].dueDate)} · includes selected payment methods`
                : committed
                  ? "Includes accepted orders awaiting confirmation"
                  : "No commitments recorded"}
            </small>
          </button>
          <button
            className="household-answer-card household-plan-answer"
            onClick={() => setTab("Settings")}
          >
            <span>
              <ShieldCheck size={17} /> PLAN & FLEX READINESS
            </span>
            <strong>{planName}</strong>
            <small>
              Flex / Pay Month End credit is not active; no plan currently
              qualifies automatically.
            </small>
          </button>
        </section>
        <HouseholdDashboard
          loading={loading}
          requests={requests}
          quotes={quotes}
          orders={orders}
          openComposer={openComposer}
          onUpload={onUpload}
          onVoice={onVoice}
          onAccept={onAccept}
          onReject={onReject}
          onPaymentMethod={onPaymentMethod}
          onConfirm={onConfirm}
          onBasketDecision={onBasketDecision}
          busy={busy}
          householdName={householdName}
        />
      </>
    );
  }

  if (tab === "Shopping requests") {
    const filtered = requests.filter((request) => {
      if (requestFilter === "Open")
        return ["draft", "published"].includes(request.status);
      if (requestFilter === "Quotes") return request.status === "quoted";
      if (requestFilter === "Completed")
        return ["completed", "cancelled"].includes(request.status);
      return true;
    });
    return (
      <PageIntro
        icon={ShoppingBasket}
        eyebrow="YOUR SHOPPING"
        title="Shopping requests"
        description="Follow each list from draft through vendor quotes and order status."
        action={openComposer}
        actionLabel="New request"
      >
        <div
          className="household-filter-row"
          role="group"
          aria-label="Filter requests"
        >
          {["All", "Open", "Quotes", "Completed"].map((filter) => (
            <button
              key={filter}
              className={requestFilter === filter ? "is-selected" : ""}
              onClick={() => setRequestFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
        {loading ? (
          <p className="ops-empty">Loading your requests…</p>
        ) : filtered.length === 0 ? (
          <EmptyPanel
            title="No requests in this view"
            text="Create a grocery list and it will appear here with its latest status."
            action={openComposer}
            actionLabel="Create a request"
          />
        ) : (
          <div className="household-request-list">
            {filtered.map((request) => {
              const requestQuotes = quotes.filter(
                (quote) => quote.request_id === request.request_id,
              );
              return (
                <article
                  className="household-request-card"
                  key={request.request_id}
                >
                  <div className="household-request-heading">
                    <div>
                      <span className="eyebrow">
                        {new Date(request.created_at).toLocaleDateString(
                          "en-NG",
                          { day: "numeric", month: "short", year: "numeric" },
                        )}
                      </span>
                      <h3>{request.title}</h3>
                    </div>
                    <span className={`status-pill status-${request.status}`}>
                      {statusLabel[request.status] ?? request.status}
                    </span>
                  </div>
                  <p>
                    {request.request_items?.length ?? 0} items
                    {request.budget_limit
                      ? ` · Budget ${money(Number(request.budget_limit))}`
                      : ""}
                  </p>
                  <div className="household-request-items">
                    {(request.request_items ?? []).map((item) => (
                      <span key={item.request_item_id}>
                        {item.item_name} · {item.quantity} {item.unit}
                      </span>
                    ))}
                  </div>
                  {requestQuotes.length > 0 && (
                    <div className="household-request-quotes">
                      <strong>
                        {requestQuotes.length} vendor{" "}
                        {requestQuotes.length === 1 ? "quote" : "quotes"}
                      </strong>
                      {requestQuotes.map((quote) => (
                        <div
                          className="household-quote-row"
                          key={quote.quote_id}
                        >
                          <span>
                            {quote.agent_profiles?.business_name ??
                              "Local vendor"}
                          </span>
                          <strong>
                            {money(Number(quote.total_amount), quote.currency)}
                          </strong>
                          <button
                            className="button button-light"
                            disabled={busy || quote.status !== "submitted"}
                            onClick={() => onAccept(quote.quote_id)}
                          >
                            {quote.status === "submitted"
                              ? "Choose quote"
                              : (statusLabel[quote.status] ?? quote.status)}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </PageIntro>
    );
  }

  if (tab === "Analytics") {
    const paidOrders = monthOrders.filter(
      (order) =>
        order.payment_status === "paid" || order.status === "completed",
    );
    const pendingOrders = monthOrders.filter(
      (order) =>
        order.status === "awaiting_payment" || order.status === "accepted",
    );
    return (
      <PageIntro
        icon={Wallet}
        eyebrow="HOUSEHOLD ANALYTICS"
        title="Spending and activity"
        description="A clear view of confirmed spending, unpaid commitments, and shopping activity."
      >
        <div className="household-stat-grid">
          <Metric
            label="Paid this month"
            value={money(spent)}
            note="Confirmed paid or completed orders"
          />
          <Metric
            label="Payment confirmation pending"
            value={money(committed)}
            note={`${pendingOrders.length} accepted order${pendingOrders.length === 1 ? "" : "s"}`}
          />
          <Metric
            label="Active requests"
            value={String(activeRequests.length)}
            note={`${quotes.length} quotes available to review`}
          />
        </div>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="ORDER HISTORY"
            title="Confirmed household spend"
            text="Order values enter household spending after payment is confirmed."
          />
          {paidOrders.length === 0 ? (
            <EmptyPanel
              title="No confirmed spending yet"
              text="Confirmed orders will appear here once their payment status is verified."
            />
          ) : (
            <div className="household-data-list">
              {paidOrders.map((order) => (
                <DataRow
                  key={order.order_id}
                  title={
                    order.quotes?.agent_profiles?.business_name ||
                    "Household order"
                  }
                  detail={`${formatDate(order.created_at?.slice(0, 10))} · ${statusLabel[order.status] ?? order.status}`}
                  amount={money(
                    Number(order.total_amount || 0),
                    order.currency,
                  )}
                />
              ))}
            </div>
          )}
        </section>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="SHOPPING ACTIVITY"
            title="Requests this month"
            text="Use request status to see where each shop is in the journey."
          />
          {requests.length === 0 ? (
            <EmptyPanel
              title="No activity to chart yet"
              text="Your shopping requests will appear here after you start a list."
              action={openComposer}
              actionLabel="Start a request"
            />
          ) : (
            <div className="household-activity-bars">
              {requests.slice(0, 6).map((request) => (
                <div
                  className="household-activity-row"
                  key={request.request_id}
                >
                  <span>{request.title}</span>
                  <div>
                    <i
                      style={{
                        width: `${Math.max(12, Math.min(100, ((request.request_items?.length ?? 0) / 8) * 100))}%`,
                      }}
                    />
                  </div>
                  <small>{statusLabel[request.status] ?? request.status}</small>
                </div>
              ))}
            </div>
          )}
        </section>
        <p className="household-data-note">
          <ShieldCheck size={15} /> A quote is an offer; household spending
          updates only after payment confirmation.
        </p>
      </PageIntro>
    );
  }

  if (tab === "Household budget") {
    const allocation = data.monthlyBudget;
    const remaining = Math.max(0, allocation - spent);
    return (
      <PageIntro
        icon={Wallet}
        eyebrow="PLAN YOUR MONTH"
        title="Household budget"
        description="Set a monthly target and compare it with confirmed spending. Accepted quotes stay in commitments until payment is confirmed."
      >
        <section className="budget-hero panel">
          <div>
            <span className="eyebrow">MONTHLY HOUSEHOLD TARGET</span>
            <strong>{money(allocation)}</strong>
            <small>Saved on this device</small>
          </div>
          <label className="budget-edit">
            Monthly target
            <input
              type="number"
              min="0"
              step="5000"
              value={data.monthlyBudget || ""}
              placeholder="Enter amount"
              onChange={(event) =>
                updateData({ monthlyBudget: Number(event.target.value || 0) })
              }
            />
          </label>
        </section>
        <div className="household-stat-grid">
          <Metric
            label="Confirmed spend"
            value={money(spent)}
            note="Paid or completed orders"
          />
          <Metric
            label="Available against target"
            value={money(remaining)}
            note="Target less confirmed spend"
          />
          <Metric
            label="Payment confirmation pending"
            value={money(committed)}
            note="Separate from confirmed spend"
          />
        </div>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="BUDGET GUIDANCE"
            title="Keep each shop within your plan"
            text="Set the optional basket limit when you create a request. Compare every vendor quote before you accept one."
          />
          <button className="button button-primary" onClick={openComposer}>
            <Plus size={16} /> Set a request budget
          </button>
        </section>
        {!allocation && (
          <p className="household-data-note">
            Add a monthly target above to see how your recorded spending
            compares.
          </p>
        )}
      </PageIntro>
    );
  }

  if (tab === "Family calendar") {
    return (
      <PageIntro
        icon={CalendarDays}
        eyebrow="HOUSEHOLD PLANS"
        title="Family calendar"
        description="Keep upcoming household events beside shopping and bill due dates."
      >
        <form className="household-inline-form" onSubmit={addEvent}>
          <label>
            Event
            <input
              className="text-input"
              value={eventName}
              onChange={(event) => setEventName(event.target.value)}
              placeholder="School meeting, market run…"
              required
            />
          </label>
          <label>
            Date
            <input
              className="text-input"
              type="date"
              value={eventDate}
              onChange={(event) => setEventDate(event.target.value)}
              required
            />
          </label>
          <label>
            Time
            <input
              className="text-input"
              type="time"
              value={eventTime}
              onChange={(event) => setEventTime(event.target.value)}
            />
          </label>
          <button className="button button-primary" type="submit">
            <Plus size={16} /> Add event
          </button>
        </form>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="UP NEXT"
            title="Household events"
            text="Events you add are saved on this device."
          />
          {data.events.length === 0 ? (
            <EmptyPanel
              title="Your calendar is clear"
              text="Add a family event or shopping reminder above."
            />
          ) : (
            <div className="household-data-list">
              {data.events
                .slice()
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((event) => (
                  <DataRow
                    key={event.id}
                    title={event.title}
                    detail={`${formatDate(event.date)} · ${event.time}`}
                    action={
                      <button
                        className="icon-button"
                        aria-label={`Remove ${event.title}`}
                        onClick={() =>
                          updateData({
                            events: data.events.filter(
                              (item) => item.id !== event.id,
                            ),
                          })
                        }
                      >
                        ×
                      </button>
                    }
                  />
                ))}
            </div>
          )}
        </section>
      </PageIntro>
    );
  }

  if (tab === "Meal plans") {
    return (
      <PageIntro
        icon={Leaf}
        eyebrow="MEALS & MARKET LISTS"
        title="Meal plans"
        description="Plan a few meals, then start a request when you’re ready to shop."
      >
        <form className="household-inline-form" onSubmit={addMeal}>
          <label>
            Day
            <select
              className="text-input"
              value={mealDay}
              onChange={(event) => setMealDay(event.target.value)}
            >
              {[
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ].map((day) => (
                <option key={day}>{day}</option>
              ))}
            </select>
          </label>
          <label className="household-form-grow">
            Meal
            <input
              className="text-input"
              value={mealName}
              onChange={(event) => setMealName(event.target.value)}
              placeholder="Add a meal idea"
              required
            />
          </label>
          <button className="button button-primary" type="submit">
            <Plus size={16} /> Add meal
          </button>
        </form>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="THIS WEEK"
            title="Your meal ideas"
            text="Meal planning is a planning aid. It does not automatically order groceries."
          />
          {data.meals.length === 0 ? (
            <EmptyPanel
              title="Start with one meal"
              text="Add meal ideas above and use them to shape your next grocery request."
            />
          ) : (
            <div className="household-meal-grid">
              {data.meals.map((meal) => (
                <article key={meal.id}>
                  <span>{meal.day}</span>
                  <strong>{meal.name}</strong>
                  <button
                    className="text-button"
                    onClick={() =>
                      updateData({
                        meals: data.meals.filter((item) => item.id !== meal.id),
                      })
                    }
                  >
                    Remove
                  </button>
                </article>
              ))}
            </div>
          )}
          <button className="button button-light" onClick={openComposer}>
            <ShoppingBasket size={16} /> Start a grocery request
          </button>
        </section>
      </PageIntro>
    );
  }

  if (tab === "Bills & utilities") {
    return (
      <PageIntro
        icon={CreditCard}
        eyebrow="UPCOMING COMMITMENTS"
        title="Bills & utilities"
        description="Track due dates and expected amounts. GoShop does not pay bills or move money in this pilot."
      >
        <div className="household-stat-grid">
          <Metric
            label="Upcoming total"
            value={money(upcomingTotal)}
            note={`${upcomingBills.length} unpaid commitment${upcomingBills.length === 1 ? "" : "s"}`}
          />
          <Metric
            label="Next due"
            value={
              upcomingBills[0]
                ? formatDate(upcomingBills[0].dueDate)
                : "None listed"
            }
            note={upcomingBills[0]?.name ?? "Add a bill below"}
          />
          <Metric
            label="Marked paid"
            value={String(data.bills.filter((bill) => bill.paid).length)}
            note="Updates this bill tracker"
          />
        </div>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="YOUR COMMITMENTS"
            title="Bills and recurring costs"
            text="Add the amount and due date you want to keep in view."
          />
          <form className="household-inline-form" onSubmit={addBill}>
            <label>
              Bill
              <input
                className="text-input"
                value={billName}
                onChange={(event) => setBillName(event.target.value)}
                placeholder="Electricity, rent, internet…"
                required
              />
            </label>
            <label>
              Amount (₦)
              <input
                className="text-input"
                type="number"
                min="0"
                value={billAmount}
                onChange={(event) => setBillAmount(event.target.value)}
                placeholder="0"
                required
              />
            </label>
            <label>
              Due date
              <input
                className="text-input"
                type="date"
                value={billDue}
                onChange={(event) => setBillDue(event.target.value)}
                required
              />
            </label>
            <button className="button button-primary" type="submit">
              <Plus size={16} /> Add bill
            </button>
          </form>
          {data.bills.length === 0 ? (
            <EmptyPanel
              title="No bills added yet"
              text="Add rent, utility, school, or subscription costs to see what’s coming up."
            />
          ) : (
            <div className="household-data-list">
              {data.bills
                .slice()
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                .map((bill) => (
                  <DataRow
                    key={bill.id}
                    title={bill.name}
                    detail={`${bill.category} · due ${formatDate(bill.dueDate)} · ${bill.paid ? "marked paid locally" : "upcoming"}`}
                    amount={money(bill.amount)}
                    action={
                      <button
                        className={`household-inline-status${bill.paid ? " is-done" : ""}`}
                        onClick={() =>
                          updateData({
                            bills: data.bills.map((item) =>
                              item.id === bill.id
                                ? { ...item, paid: !item.paid }
                                : item,
                            ),
                          })
                        }
                      >
                        {bill.paid ? (
                          <>
                            <Check size={14} /> Paid
                          </>
                        ) : (
                          "Mark paid"
                        )}
                      </button>
                    }
                  />
                ))}
            </div>
          )}
        </section>
        <p className="household-data-note">
          <ShieldCheck size={15} /> No bill payments are processed here. GoShop
          records only the status you mark.
        </p>
      </PageIntro>
    );
  }

  if (tab === "Documents") {
    return (
      <PageIntro
        icon={FileText}
        eyebrow="HOUSEHOLD FILES"
        title="Documents"
        description="Keep a simple list of household files you may want to refer to later."
      >
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="LOCAL FILE LIST"
            title="Add a document"
            text="In this preview, only file names are stored in this browser. Files are not uploaded to GoShop."
          />
          <label className="button button-light household-file-button">
            <Plus size={16} /> Choose files
            <input type="file" multiple onChange={addDocuments} />
          </label>
          {data.documents.length === 0 ? (
            <EmptyPanel
              title="No documents saved"
              text="Choose a file to add its name to this local list."
            />
          ) : (
            <div className="household-data-list">
              {data.documents.map((document) => (
                <DataRow
                  key={document.id}
                  title={document.name}
                  detail={`Added ${formatDate(document.addedAt.slice(0, 10))}`}
                  action={
                    <button
                      className="text-button"
                      onClick={() =>
                        updateData({
                          documents: data.documents.filter(
                            (item) => item.id !== document.id,
                          ),
                        })
                      }
                    >
                      Remove
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </section>
      </PageIntro>
    );
  }

  if (tab === "Settings") {
    return (
      <PageIntro
        icon={Home}
        eyebrow="HOUSEHOLD SETTINGS"
        title="Plan and Flex readiness"
        description="Review the plan tracked for this household and what it does—and does not—mean for GoShop Flex."
      >
        <section className="plan-status-card">
          <div className="plan-status-mark">
            <ShieldCheck size={21} />
          </div>
          <div>
            <span className="eyebrow">CURRENT ACCESS</span>
            <h3>{planName}</h3>
            <p>
              GoShop plans are not available for purchase yet. No paid
              subscription is active.
            </p>
          </div>
          <span className="status-pill status-awaiting_payment">
            Pilot access
          </span>
        </section>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="HOUSEHOLD PLAN"
            title="Plan options are coming soon"
            text="Paid plans and billing are not connected yet. This workspace remains on pilot access."
          />
        </section>
        <section className="flex-readiness-card">
          <span className="eyebrow">GOSHOP FLEX / PAY MONTH END</span>
          <h3>Credit eligibility is not active yet.</h3>
          <p>
            No plan currently qualifies a household automatically. GoShop is not
            connected to a credit provider and does not run eligibility checks
            or approve credit in this pilot.
          </p>
          <div className="flex-readiness-steps">
            <span>
              <Check size={15} /> Keep household details current
            </span>
            <span>
              <Check size={15} /> Build a record of confirmed orders
            </span>
            <span>
              <CircleHelp size={15} /> Wait for official eligibility rules
            </span>
          </div>
        </section>
      </PageIntro>
    );
  }

  if (tab === "Support" || tab === "Help center") {
    return (
      <PageIntro
        icon={CircleHelp}
        eyebrow="GOSHOP SUPPORT"
        title={tab === "Support" ? "Talk to GoShop" : "Help center"}
        description="Find guidance for the request-and-quote pilot and the household workspace."
      >
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="COMMON QUESTIONS"
            title="How can we help?"
            text="These answers reflect what the current GoShop pilot supports."
          />
          {[
            [
              "How do I start shopping?",
              "Create a grocery request, review your list, and send it to vendors when you’re ready.",
            ],
            [
              "When does a quote count as spending?",
              "A quote is an offer. It counts toward household spending once the selected payment method is confirmed.",
            ],
            [
              "Can I use GoShop Flex?",
              "No. Flex / Pay Month End is not active, and no credit eligibility checks are being run.",
            ],
          ].map(([question, answer]) => (
            <details className="household-help-item" key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
        <section className="panel household-data-panel">
          <PanelTitle
            eyebrow="NEED MORE HELP?"
            title="Contact support"
            text="Support messaging is not connected yet."
          />
          <p className="household-data-note">
            <Sparkles size={15} /> Contact details will appear here when GoShop
            support is available.
          </p>
        </section>
      </PageIntro>
    );
  }

  return (
    <PageIntro
      icon={Home}
      eyebrow="HOUSEHOLD WORKSPACE"
      title={tab}
      description="Choose a section from the sidebar to continue."
    >
      <EmptyPanel
        title="This section is not available"
        text="Return to Overview to see your household summary."
        action={() => setTab("Overview")}
        actionLabel="Go to Overview"
      />
    </PageIntro>
  );
}

function PageIntro({
  icon: Icon,
  eyebrow,
  title,
  description,
  action,
  actionLabel,
  children,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  action?: () => void;
  actionLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="household-page-content">
      <div className="household-page-intro">
        <div className="household-page-icon">
          <Icon size={21} />
        </div>
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        {action && (
          <button className="button button-primary" onClick={action}>
            <Plus size={16} /> {actionLabel}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function PanelTitle({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <div className="panel-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <article className="household-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function DataRow({
  title,
  detail,
  amount,
  action,
}: {
  title: string;
  detail: string;
  amount?: string;
  action?: ReactNode;
}) {
  return (
    <article className="household-data-row">
      <div>
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>
      {amount && <strong>{amount}</strong>}
      {action}
    </article>
  );
}

function EmptyPanel({
  title,
  text,
  action,
  actionLabel,
}: {
  title: string;
  text: string;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="household-empty">
      <span>
        <Sparkles size={18} />
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
      {action && (
        <button className="button button-light" onClick={action}>
          {actionLabel ?? "Continue"} <ArrowRight size={14} />
        </button>
      )}
    </div>
  );
}
