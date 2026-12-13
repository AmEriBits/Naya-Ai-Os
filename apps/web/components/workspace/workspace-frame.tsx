import type { ReactNode } from "react";

import {
  Activity,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  CreditCard,
  FileText,
  Home,
  Leaf,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Settings2,
  Store,
  Truck,
  Wallet,
} from "lucide-react";
import GoShopBrand from "@/components/ui/goshop-brand";

import type { LucideIcon } from "lucide-react";

import type { Role } from "@/app/types";

type NavItem = { label: string; mobileLabel: string; icon: LucideIcon };

export default function WorkspaceFrame({
  role,
  vendorName,
  localMode,
  liveStatus,
  sessionEmail,
  hasVendorProfile,
  tab,
  setTab,
  onSignOut,
  error,
  clearError,
  onNewRequest,
  pageTitle,
  pageDescription,
  outstandingQuotes,
  children,
}: {
  role: Role;
  vendorName: string;
  localMode: boolean;
  liveStatus: string;
  sessionEmail: string;
  hasVendorProfile: boolean;
  tab: string;
  setTab: (value: string) => void;
  onSignOut: () => void;
  error: string;
  clearError: () => void;
  onNewRequest: () => void;
  pageTitle: string;
  pageDescription: string;
  outstandingQuotes: number;
  children: ReactNode;
}) {
  const nav: NavItem[] =
    role === "household"
      ? [
          { label: "Overview", mobileLabel: "Home", icon: Home },
          { label: "Analytics", mobileLabel: "Insights", icon: Activity },
          {
            label: "Shopping requests",
            mobileLabel: "Requests",
            icon: ShoppingBasket,
          },
          {
            label: "Household budget",
            mobileLabel: "Budget",
            icon: Wallet,
          },
          {
            label: "Family calendar",
            mobileLabel: "Calendar",
            icon: CalendarDays,
          },
        ]
      : role === "vendor"
        ? [
            { label: "Overview", mobileLabel: "Home", icon: Home },
            { label: "Open requests", mobileLabel: "Requests", icon: Package },
            { label: "Orders", mobileLabel: "Orders", icon: Truck },
            { label: "Earnings", mobileLabel: "Earnings", icon: Wallet },
          ]
        : [
            { label: "Overview", mobileLabel: "Home", icon: Home },
            {
              label: "Orders & payments",
              mobileLabel: "Orders",
              icon: CreditCard,
            },
            { label: "Vendor review", mobileLabel: "Vendors", icon: Store },
            { label: "Disputes", mobileLabel: "Disputes", icon: ShieldCheck },
          ];
  const pageEyebrow =
    role === "admin"
      ? "PLATFORM OPERATIONS"
      : role === "vendor"
        ? "VENDOR WORKSPACE"
        : "YOUR HOME, IN GOOD HANDS";
  const workspaceName =
    role === "household"
      ? "My household"
      : role === "vendor"
        ? vendorName ||
          (hasVendorProfile ? "Vendor workspace" : "Vendor application")
        : "GoShop operations";
  const workspaceSubtitle =
    role === "household"
      ? "Household workspace"
      : role === "vendor"
        ? hasVendorProfile || localMode
          ? "Vendor workspace"
          : "Vendor application"
        : "Admin console";
  const identity = (
    <>
      <div className="workspace-avatar">
        {role === "household" ? "H" : role === "vendor" ? "V" : "A"}
      </div>
      <div>
        <strong>{workspaceName}</strong>
        <small>{workspaceSubtitle}</small>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="/" className="brand">
          <GoShopBrand tone="dark" compact />
        </a>
        <div className="workspace-control">
          <div className="workspace-switch workspace-switch-static">
            {identity}
          </div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="side-nav">
          {nav.map(({ label, mobileLabel, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${tab === label ? "active" : ""}`}
              onClick={() => setTab(label)}
              aria-label={label}
              title={label}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span className="nav-item-label" data-mobile-label={mobileLabel}>
                {label}
              </span>
              {label === "Shopping requests" && outstandingQuotes > 0 && (
                <b className="nav-count">{outstandingQuotes}</b>
              )}
            </button>
          ))}
        </nav>
        {role === "household" && (
          <>
            <div className="nav-label nav-label-spaced">YOUR HOME</div>
            <nav className="side-nav">
              <button
                className={`nav-item ${tab === "Meal plans" ? "active" : ""}`}
                onClick={() => setTab("Meal plans")}
                aria-label="Meal plans"
                title="Meal plans"
              >
                <Leaf size={18} />
                <span>Meal plans</span>
                <span className="soon-dot" />
              </button>
              <button
                className={`nav-item ${tab === "Bills & utilities" ? "active" : ""}`}
                onClick={() => setTab("Bills & utilities")}
                aria-label="Bills & utilities"
                title="Bills & utilities"
              >
                <CreditCard size={18} />
                <span>Bills & utilities</span>
              </button>
              <button
                className={`nav-item ${tab === "Documents" ? "active" : ""}`}
                onClick={() => setTab("Documents")}
                aria-label="Documents"
                title="Documents"
              >
                <FileText size={18} />
                <span>Documents</span>
              </button>
            </nav>
          </>
        )}
        <div className="sidebar-bottom">
          <div className="support-card">
            <div className="support-icon">
              <MessageCircle size={17} />
            </div>
            <strong>Need a hand?</strong>
            <p>Your GoShop concierge is one message away.</p>
            <button onClick={() => setTab("Support")}>
              Talk to GoShop <ArrowUpRight size={14} />
            </button>
          </div>
          <button
            className={`nav-item settings-item ${tab === "Settings" ? "active" : ""}`}
            onClick={() => setTab("Settings")}
            aria-label="Settings"
            title="Settings"
          >
            <Settings2 size={18} />
            <span>Settings</span>
          </button>
          <div className="profile-row">
            <div className="profile-avatar">
              {(sessionEmail[0] ?? "N").toUpperCase()}
            </div>
            <div className="profile-copy">
              <strong>{sessionEmail.split("@")[0]}</strong>
              <small>{liveStatus}</small>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-area" id="top">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{tab}</strong>
          </div>
          <div className="top-actions">
            <button
              className="icon-button notification-button"
              aria-label="Notifications"
            >
              <Bell size={18} />
              <i />
            </button>
            <button
              className="button button-light top-sign-out"
              type="button"
              onClick={() => onSignOut()}
            >
              <LogOut size={15} /> Sign out
            </button>
            <div className="top-avatar">
              {(sessionEmail[0] ?? "N").toUpperCase()}
            </div>
          </div>
        </header>
        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="live-dot" /> {pageEyebrow}
              </div>
              <h1>{pageTitle}</h1>
              <p>{pageDescription}</p>
            </div>
            <div className="heading-actions">
              <button
                className="button button-light"
                onClick={() => setTab("Help center")}
              >
                <CircleHelp size={16} /> Help center
              </button>
              {role === "household" && (
                <button
                  className="button button-primary"
                  onClick={onNewRequest}
                >
                  <Plus size={17} /> New request
                </button>
              )}
            </div>
          </div>
          {error && (
            <div className="notice notice-error">
              <span>{error}</span>
              <button onClick={clearError} aria-label="Dismiss">
                <span aria-hidden="true">×</span>
              </button>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
