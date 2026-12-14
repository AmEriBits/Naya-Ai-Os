"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  Activity,
  BarChart3,
  BrainCircuit,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CircleCheck,
  ChevronRight,
  CircleHelp,
  CreditCard,
  FileText,
  Home,
  LoaderCircle,
  Leaf,
  LogOut,
  MessageCircle,
  Megaphone,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Settings2,
  Store,
  Truck,
  UserRound,
  Users,
  Wallet,
  CircleDollarSign,
  X,
} from "lucide-react";
import GoShopBrand from "@/components/ui/goshop-brand";

import type { LucideIcon } from "lucide-react";

import type { Role } from "@/app/types";

type NavItem = {
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
  comingSoon?: boolean;
};

export default function WorkspaceFrame({
  role,
  vendorName,
  localMode,
  liveStatus,
  sessionEmail,
  sessionName,
  sessionAvatarUrl,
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
  busy,
  toast,
  clearToast,
  children,
}: {
  role: Role;
  vendorName: string;
  localMode: boolean;
  liveStatus: string;
  sessionEmail: string;
  sessionName: string;
  sessionAvatarUrl: string;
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
  busy: boolean;
  toast: string;
  clearToast: () => void;
  children: ReactNode;
}) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileName =
    sessionName.trim() || sessionEmail.split("@")[0] || "GoShop member";
  const avatarInitials = profileName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileMenuOpen]);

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
            { label: "Vendor review", mobileLabel: "Vendors", icon: Store },
            { label: "Orders", mobileLabel: "Orders", icon: Truck },
            { label: "Disputes", mobileLabel: "Disputes", icon: ShieldCheck },
            {
              label: "Sales",
              mobileLabel: "Sales",
              icon: CircleDollarSign,
              comingSoon: true,
            },
            {
              label: "Analytics",
              mobileLabel: "Analytics",
              icon: BarChart3,
              comingSoon: true,
            },
            {
              label: "Marketing",
              mobileLabel: "Marketing",
              icon: Megaphone,
              comingSoon: true,
            },
            { label: "CRM", mobileLabel: "CRM", icon: Users, comingSoon: true },
            {
              label: "SaaS plans",
              mobileLabel: "Plans",
              icon: Wallet,
              comingSoon: true,
            },
            {
              label: "AI usage",
              mobileLabel: "AI usage",
              icon: BrainCircuit,
              comingSoon: true,
            },
            {
              label: "Logistics",
              mobileLabel: "Logistics",
              icon: Truck,
              comingSoon: true,
            },
            { label: "Accounts", mobileLabel: "Accounts", icon: UserRound },
          ];
  const navGroups =
    role === "admin"
      ? [
          { title: "WORKSPACE", items: nav.slice(0, 1) },
          { title: "MARKETPLACE", items: nav.slice(1, 4) },
          { title: "INSIGHTS", items: nav.slice(4, 6) },
          { title: "GROWTH", items: nav.slice(6, 9) },
          { title: "OPERATIONS", items: nav.slice(9, 11) },
          { title: "ACCESS", items: nav.slice(11) },
        ]
      : [{ title: "WORKSPACE", items: nav }];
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
        {navGroups.map((group, groupIndex) => (
          <section
            className={groupIndex ? "admin-nav-group" : ""}
            key={group.title}
          >
            <div
              className={`nav-label ${groupIndex ? "nav-label-spaced" : ""}`}
            >
              {group.title}
            </div>
            <nav className="side-nav">
              {group.items.map((navItem) => {
                const { label, mobileLabel, icon: Icon, comingSoon } = navItem;
                return (
                  <button
                    key={label}
                    className={`nav-item ${tab === label ? "active" : ""}`}
                    onClick={() => setTab(label)}
                    aria-label={label}
                    title={comingSoon ? `${label} · Coming soon` : label}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    <span
                      className="nav-item-label"
                      data-mobile-label={mobileLabel}
                    >
                      {label}
                    </span>
                    {role === "admin" && comingSoon && (
                      <span className="nav-coming-soon">Coming soon</span>
                    )}
                    {label === "Shopping requests" && outstandingQuotes > 0 && (
                      <b className="nav-count">{outstandingQuotes}</b>
                    )}
                  </button>
                );
              })}
            </nav>
          </section>
        ))}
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
            <div className="account-menu-anchor" ref={profileMenuRef}>
              <button
                className="top-avatar account-avatar-button"
                type="button"
                aria-label={`Open profile menu for ${profileName}`}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((open) => !open)}
              >
                {sessionAvatarUrl ? (
                  // Firebase Google accounts may provide an account photo.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={sessionAvatarUrl} alt="" />
                ) : (
                  <span>{avatarInitials || "G"}</span>
                )}
              </button>
              {profileMenuOpen && (
                <div
                  className="account-menu"
                  role="menu"
                  aria-label="Profile menu"
                >
                  <div className="account-menu-identity">
                    <div className="account-menu-avatar">
                      {sessionAvatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={sessionAvatarUrl} alt="" />
                      ) : (
                        <span>{avatarInitials || "G"}</span>
                      )}
                    </div>
                    <div className="account-menu-copy">
                      <strong>{profileName}</strong>
                      <span>{sessionEmail}</span>
                    </div>
                  </div>
                  <div className="account-menu-workspace">
                    <span className="account-menu-workspace-mark">
                      {role === "household"
                        ? "H"
                        : role === "vendor"
                          ? "V"
                          : "G"}
                    </span>
                    <span>
                      <strong>{workspaceName}</strong>
                      <small>{workspaceSubtitle}</small>
                    </span>
                  </div>
                  <div className="account-menu-divider" />
                  <button
                    className="account-menu-item"
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setTab("Settings");
                    }}
                  >
                    <UserRound size={17} /> Profile & preferences
                  </button>
                  <button
                    className="account-menu-item"
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setTab("Help center");
                    }}
                  >
                    <CircleHelp size={17} /> Help center
                  </button>
                  <div className="account-menu-divider" />
                  <button
                    className="account-menu-item account-menu-signout"
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      void onSignOut();
                    }}
                  >
                    <LogOut size={17} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="content-wrap">
          {busy && (
            <div
              className="workspace-progress"
              role="status"
              aria-live="polite"
            >
              <LoaderCircle className="spin" size={15} />
              Working on your update…
            </div>
          )}
          {toast && (
            <div className="goshop-toast" role="status" aria-live="polite">
              <CircleCheck size={18} />
              <span>{toast}</span>
              <button
                type="button"
                onClick={clearToast}
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          )}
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
