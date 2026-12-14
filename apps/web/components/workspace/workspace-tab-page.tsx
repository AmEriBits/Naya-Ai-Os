import {
  ArrowRight,
  CircleHelp,
  FileText,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
  CircleDollarSign,
  BarChart3,
  Megaphone,
  Users,
  BrainCircuit,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { money, paymentMethodLabel, statusLabel } from "@/app/lib/format";
import type { Role } from "@/app/types";
import type { ShoppingRequest } from "@/app/lib/workspace-types";
import AdminComingSoonDashboard from "@/components/workspace/admin-coming-soon-dashboard";
import type { AdminPreviewSection } from "@/components/workspace/admin-coming-soon-data";

export default function WorkspaceTabPage({
  role,
  tab,
  loading,
  requests,
  orders,
  vendors,
  disputes,
  busy,
  onQuote,
  onStatus,
  onVerify,
  onResolve,
}: {
  role: Role;
  tab: string;
  loading: boolean;
  requests: ShoppingRequest[];
  orders: Record<string, any>[];
  vendors: Record<string, any>[];
  disputes: Record<string, any>[];
  busy: boolean;
  onQuote: (request: ShoppingRequest) => void;
  onStatus: (id: string, status: string) => void;
  onVerify: (id: string, status: string) => void;
  onResolve: (id: string) => void;
}) {
  if (role === "vendor") {
    if (tab === "Open requests")
      return (
        <TabPage
          icon={Store}
          eyebrow="MATCHED TO YOUR AREA"
          title="Open requests"
          description="Review eligible household requests and prepare a clear quote."
        >
          {loading ? (
            <p className="ops-empty">Loading requests…</p>
          ) : requests.length === 0 ? (
            <Empty text="New requests from households in your service area will appear here." />
          ) : (
            <div className="vendor-request-grid">
              {requests.map((request) => (
                <article
                  className="vendor-request-card"
                  key={request.request_id}
                >
                  <span className="new-request-pill">
                    New request ·{" "}
                    {new Date(request.created_at).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <h4>{request.title}</h4>
                  <p>
                    {request.request_items?.length ?? 0} items ·{" "}
                    {request.budget_limit
                      ? `Household budget ${money(Number(request.budget_limit))}`
                      : "No budget supplied"}
                  </p>
                  <div className="vendor-item-tags">
                    {(request.request_items ?? []).slice(0, 5).map((item) => (
                      <span key={item.request_item_id}>
                        {item.item_name}{" "}
                        <b>
                          {item.quantity} {item.unit}
                        </b>
                      </span>
                    ))}
                  </div>
                  <button
                    className="button button-primary quote-cta"
                    onClick={() => onQuote(request)}
                  >
                    Build a quote <ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </TabPage>
      );
    if (tab === "Orders")
      return (
        <TabPage
          icon={Truck}
          eyebrow="FULFILMENT"
          title="Orders"
          description="Keep accepted orders moving and record each fulfilment step."
        >
          {loading ? (
            <p className="ops-empty">Loading orders…</p>
          ) : orders.length === 0 ? (
            <Empty text="Orders will appear after a household accepts one of your quotes." />
          ) : (
            <div className="ops-list">
              {orders.map((order) => {
                const next: Record<string, string> = {
                  confirmed: "shopping",
                  shopping: "ready_for_handoff",
                  ready_for_handoff: "out_for_delivery",
                  out_for_delivery: "delivered",
                };
                const label: Record<string, string> = {
                  shopping: "Start shopping",
                  ready_for_handoff: "Mark ready",
                  out_for_delivery: "Hand to delivery",
                  delivered: "Confirm delivery",
                };
                return (
                  <article className="ops-row" key={order.order_id}>
                    <div className="ops-main">
                      <strong>
                        {order.households?.name || "Household order"}
                      </strong>
                      <span>
                        {order.order_id} ·{" "}
                        {new Date(order.created_at).toLocaleDateString(
                          "en-NG",
                          { day: "numeric", month: "short", year: "numeric" },
                        )}
                      </span>
                    </div>
                    <div className="ops-aside">
                      <span className={`status-pill status-${order.status}`}>
                        {order.status === "awaiting_payment" &&
                        order.payment_method
                          ? "Payment method selected"
                          : (statusLabel[order.status] ?? order.status)}
                      </span>
                      <strong>
                        {money(Number(order.total_amount || 0), order.currency)}
                      </strong>
                      {next[order.status] && (
                        <button
                          className="button button-light"
                          disabled={busy}
                          onClick={() =>
                            onStatus(order.order_id, next[order.status])
                          }
                        >
                          {label[next[order.status]]}
                        </button>
                      )}
                      {order.status === "awaiting_payment" && (
                        <small>
                          {order.payment_method
                            ? `Payment method selected: ${paymentMethodLabel[order.payment_method] ?? "not specified"}`
                            : "Choose a payment method to continue."}
                        </small>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </TabPage>
      );
    if (tab === "Earnings") {
      const completed = orders.filter((order) => order.status === "completed");
      const total = completed.reduce(
        (sum, order) => sum + Number(order.total_amount || 0),
        0,
      );
      return (
        <TabPage
          icon={Wallet}
          eyebrow="VENDOR FINANCE"
          title="Earnings"
          description="Track confirmed order value and payment status for your shop."
        >
          <div className="household-stat-grid">
            <Metric
              label="Completed order value"
              value={money(total)}
              note={`${completed.length} completed order${completed.length === 1 ? "" : "s"}`}
            />
            <Metric
              label="Payout status"
              value="Pending confirmation"
              note="Settlement details follow the selected payment route"
            />
            <Metric
              label="Payment confirmation pending"
              value={money(
                orders
                  .filter((order) => order.status === "awaiting_payment")
                  .reduce(
                    (sum, order) => sum + Number(order.total_amount || 0),
                    0,
                  ),
              )}
              note="Not yet included in earnings"
            />
          </div>
          <section className="panel household-data-panel">
            <h3>Payment clarity</h3>
            <p className="household-data-note">
              <ShieldCheck size={15} /> Completed order value appears here after
              the payment status is confirmed.
            </p>
          </section>
        </TabPage>
      );
    }
  }

  if (role === "admin") {
    if (tab === "Orders" || tab === "Orders & payments")
      return (
        <TabPage
          icon={Truck}
          eyebrow="ORDER CONTROL TOWER"
          title="Orders"
          description="Monitor recent orders and their fulfilment status."
        >
          {loading ? (
            <p className="ops-empty">Loading orders…</p>
          ) : orders.length === 0 ? (
            <Empty text="No order records are available." />
          ) : (
            <div className="ops-list">
              {orders.map((order) => (
                <article className="ops-row" key={order.order_id}>
                  <div className="ops-main">
                    <strong>
                      {order.households?.name || "Household"} ·{" "}
                      {order.quotes?.agent_profiles?.business_name || "Vendor"}
                    </strong>
                    <span>
                      {order.order_id} ·{" "}
                      {new Date(order.created_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="ops-aside">
                    <span className={`status-pill status-${order.status}`}>
                      {statusLabel[order.status] ?? order.status}
                    </span>
                    <strong>
                      {money(Number(order.total_amount || 0), order.currency)}
                    </strong>
                    <small>Funds are not represented as held</small>
                  </div>
                </article>
              ))}
            </div>
          )}
        </TabPage>
      );
    if (tab === "Vendor review") {
      const pending = vendors.filter(
        (vendor) => vendor.verification_status === "pending",
      );
      return (
        <TabPage
          icon={Store}
          eyebrow="VENDOR TRUST"
          title="Vendor review"
          description="Verify vendor applications before they can quote on household requests."
        >
          {loading ? (
            <p className="ops-empty">Loading vendor applications…</p>
          ) : pending.length === 0 ? (
            <Empty text="No vendor applications are waiting for review." />
          ) : (
            <div className="ops-list">
              {pending.map((vendor) => (
                <article className="ops-row" key={vendor.agent_id}>
                  <div className="ops-main">
                    <strong>{vendor.business_name}</strong>
                    <span>
                      {vendor.agent_type} · {vendor.service_area} ·{" "}
                      {vendor.profiles?.full_name || "Contact not provided"}
                    </span>
                  </div>
                  <div className="ops-actions">
                    <button
                      className="button button-primary"
                      disabled={busy}
                      onClick={() => onVerify(vendor.agent_id, "verified")}
                    >
                      Verify
                    </button>
                    <button
                      className="button button-light"
                      disabled={busy}
                      onClick={() => onVerify(vendor.agent_id, "rejected")}
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </TabPage>
      );
    }
    if (tab === "Disputes")
      return (
        <TabPage
          icon={ShieldCheck}
          eyebrow="CUSTOMER CARE"
          title="Disputes"
          description="Review delivery issues and record an operator resolution."
        >
          {loading ? (
            <p className="ops-empty">Loading disputes…</p>
          ) : disputes.length === 0 ? (
            <Empty text="No open disputes need attention." />
          ) : (
            <div className="ops-list">
              {disputes.map((dispute) => (
                <article className="ops-row" key={dispute.dispute_id}>
                  <div className="ops-main">
                    <strong>
                      Order {String(dispute.order_id).slice(0, 8)} ·{" "}
                      {dispute.reason}
                    </strong>
                    <span>{dispute.description}</span>
                  </div>
                  <button
                    className="button button-primary"
                    disabled={busy}
                    onClick={() => onResolve(dispute.dispute_id)}
                  >
                    Resolve with note
                  </button>
                </article>
              ))}
            </div>
          )}
          <p className="household-data-note">
            <ShieldCheck size={15} /> Record any refund decision and its
            follow-up status here.
          </p>
        </TabPage>
      );
    const comingSoon: Record<
      AdminPreviewSection,
      { icon: LucideIcon; description: string }
    > = {
      Sales: {
        icon: CircleDollarSign,
        description:
          "Sales reporting will be available when GoShop has verified payment and settlement records to report.",
      },
      Analytics: {
        icon: BarChart3,
        description:
          "Marketplace analytics will be available when live request, quote, and order reporting is connected.",
      },
      Marketing: {
        icon: Megaphone,
        description: "Campaign planning and delivery are not connected yet.",
      },
      CRM: {
        icon: Users,
        description:
          "Household and vendor relationship tools are not connected yet.",
      },
      "SaaS plans": {
        icon: Wallet,
        description:
          "Subscription plans and recurring billing are not available yet.",
      },
      "AI usage": {
        icon: BrainCircuit,
        description:
          "AI usage reporting will be available when provider telemetry is connected.",
      },
      Logistics: {
        icon: Truck,
        description:
          "Courier and live delivery tracking are not connected yet.",
      },
    };
    const previewSection = Object.keys(comingSoon).find(
      (section): section is AdminPreviewSection => section === tab,
    );
    const upcoming = previewSection ? comingSoon[previewSection] : undefined;
    if (previewSection && upcoming)
      return (
        <TabPage
          icon={upcoming.icon}
          eyebrow="COMING SOON"
          title={tab}
          description={upcoming.description}
        >
          <AdminComingSoonDashboard section={previewSection} />
        </TabPage>
      );
  }

  const title =
    tab === "Settings"
      ? "Workspace settings"
      : tab === "Support"
        ? "Talk to GoShop"
        : "Help center";
  return (
    <TabPage
      icon={tab === "Settings" ? FileText : CircleHelp}
      eyebrow="WORKSPACE"
      title={title}
      description="Get help and review the current workspace capabilities."
    >
      <section className="panel household-data-panel">
        <h3>
          {tab === "Settings" ? "Account and access" : "How can we help?"}
        </h3>
        <p className="household-data-note">
          <ShieldCheck size={15} /> Contact your GoShop administrator for
          account and access changes.
        </p>
      </section>
    </TabPage>
  );
}

function TabPage({
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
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
      </div>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="household-empty">
      <span>
        <CircleHelp size={18} />
      </span>
      <strong>Nothing to show yet</strong>
      <p>{text}</p>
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
