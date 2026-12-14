"use client";

import { Clock3, LoaderCircle, ShieldCheck } from "lucide-react";
import AuthScreen from "@/components/auth/auth-screen";
import ResetPasswordScreen from "@/components/auth/reset-password-screen";
import SignupScreen from "@/components/auth/signup-screen";
import LandingPage from "@/components/landing/landing-page";
import PricingPage from "@/components/landing/pricing-page";
import SetupHousehold from "@/components/onboarding/setup-household";
import VendorOnboarding from "@/components/onboarding/vendor-onboarding";
import QuoteDialog from "@/components/requests/quote-dialog";
import ShoppingRequestDialog from "@/components/requests/shopping-request-dialog";
import AdminDashboard from "@/components/workspace/admin-dashboard";
import AdminAccountsPage from "@/components/workspace/admin-accounts-page";
import VendorDashboard from "@/components/workspace/vendor-dashboard";
import HouseholdWorkspacePages from "@/components/workspace/household-workspace-pages";
import WorkspaceTabPage from "@/components/workspace/workspace-tab-page";
import WorkspaceFrame from "@/components/workspace/workspace-frame";
import GoShopBrand from "@/components/ui/goshop-brand";
import useNayaApp from "@/app/hooks/useNayaApp";

export default function NayaApp() {
  const app = useNayaApp();

  if (app.pathname === "/")
    return (
      <LandingPage
        onLogin={() => app.goTo("/login")}
        onStart={
          app.session
            ? () => app.goTo("/app/household")
            : () => app.startSignup("household")
        }
        startLabel={app.session ? "Open workspace" : "Create an account"}
      />
    );
  if (app.pathname === "/pricing")
    return (
      <PricingPage
        onLogin={() => app.goTo("/login")}
        onStart={
          app.session
            ? () => app.goTo("/app/household")
            : () => app.startSignup("household")
        }
        startLabel={app.session ? "Open workspace" : "Create an account"}
      />
    );
  if (app.workspaceEntryLoading)
    return (
      <main
        className="workspace-loading-screen"
        role="status"
        aria-live="polite"
      >
        <div className="workspace-loading-card">
          <GoShopBrand tone="dark" compact />
          <span className="workspace-loading-icon">
            <LoaderCircle className="spin" size={23} />
          </span>
          <h1>Getting your GoShop workspace ready</h1>
          <p>Securely loading your workspace and latest activity…</p>
          <div className="workspace-loading-track">
            <span />
          </div>
        </div>
      </main>
    );
  if (app.pathname === "/signup" && !app.session)
    return (
      <SignupScreen
        busy={app.busy || app.loading}
        error={app.error}
        onSubmit={app.createAccount}
        defaultRole={app.signupRole}
        initialEmail={app.authEmail}
      />
    );
  if (app.passwordRecovery && app.session)
    return (
      <ResetPasswordScreen
        busy={app.busy}
        error={app.error}
        onSubmit={app.completePasswordReset}
      />
    );
  if (
    app.pathname === "/admin/login" ||
    !app.session ||
    app.pathname === "/login"
  )
    return (
      <AuthScreen
        email={app.authEmail}
        setEmail={app.setAuthEmail}
        password={app.authPassword}
        setPassword={app.setAuthPassword}
        adminMode={app.pathname === "/admin/login"}
        signInRole={app.signInRole}
        setSignInRole={app.setSignInRole}
        vendorBusinessName={app.signInBusinessName}
        setVendorBusinessName={app.setSignInBusinessName}
        onSubmit={app.handleAuth}
        busy={app.busy}
        error={app.error}
        notice={app.signupNotice}
        onGoogle={() => app.handleGoogleAuth()}
        onForgotPassword={app.sendPasswordReset}
        onCreateAccount={app.startSignup}
      />
    );
  const householdPageCopy: Record<
    string,
    { title: string; description: string }
  > = {
    Overview: {
      title: "A little more room to breathe.",
      description: "One thoughtful place for the things that keep home moving.",
    },
    Analytics: {
      title: "Spending and activity",
      description:
        "A clear view of confirmed spending, commitments, and shopping activity.",
    },
    "Shopping requests": {
      title: "Shopping requests",
      description:
        "Follow each list from draft through vendor quotes and order status.",
    },
    "Household budget": {
      title: "Household budget",
      description:
        "Set a monthly target and track confirmed spending against it.",
    },
    "Family calendar": {
      title: "Family calendar",
      description: "Keep household events and shopping plans in one place.",
    },
    "Meal plans": {
      title: "Meal plans",
      description: "Plan meals and prepare for your next grocery request.",
    },
    "Bills & utilities": {
      title: "Bills & utilities",
      description: "Track due dates and expected household costs.",
    },
    Documents: {
      title: "Documents",
      description: "Keep a simple list of important household files.",
    },
    Settings: {
      title: "Plan and Flex readiness",
      description: "Review your household plan and GoShop Flex availability.",
    },
  };
  const pageTitle =
    app.role === "household"
      ? (householdPageCopy[app.tab]?.title ?? app.tab)
      : app.role === "vendor"
        ? app.tab === "Overview"
          ? "Your shop, running smoothly."
          : app.tab
        : app.tab === "Accounts"
          ? "GoShop user accounts"
          : app.tab === "Overview"
            ? "GoShop operations, at a glance."
            : app.tab;
  const pageDescription =
    app.role === "household"
      ? (householdPageCopy[app.tab]?.description ?? "Household workspace")
      : app.role === "vendor"
        ? app.tab === "Overview"
          ? "See real household requests and send a clear, itemized quote."
          : `Manage ${app.tab.toLowerCase()} in your vendor workspace.`
        : app.tab === "Accounts"
          ? "Review sign-in activity and manage account access."
          : app.tab === "Overview"
            ? "Review live orders, vendor applications, disputes, and payment states."
            : `Review ${app.tab.toLowerCase()} in the restricted operations workspace.`;

  return (
    <WorkspaceFrame
      role={app.role}
      vendorName={app.vendorName}
      localMode={app.localMode}
      liveStatus={app.liveStatus}
      sessionEmail={app.session.user.email ?? ""}
      sessionName={
        app.session.user.displayName ??
        app.session.user.user_metadata?.full_name ??
        ""
      }
      sessionAvatarUrl={app.session.user.photoURL ?? ""}
      hasVendorProfile={app.hasVendorProfile}
      tab={app.tab}
      setTab={app.setTab}
      onSignOut={app.signOut}
      error={app.error}
      clearError={() => app.setError("")}
      onNewRequest={app.openMarketRequest}
      pageTitle={pageTitle}
      pageDescription={pageDescription}
      outstandingQuotes={app.outstandingQuotes}
      busy={app.busy}
      toast={app.feedbackToast}
      clearToast={() => app.setFeedbackToast("")}
    >
      {app.setupState === "no-household" && app.role === "household" && (
        <SetupHousehold
          onSubmit={app.createHousehold}
          busy={app.busy}
          error={app.error}
          name={app.householdName}
          setName={app.setHouseholdName}
          address={app.address}
          setAddress={app.setAddress}
          serviceArea={app.householdServiceArea}
          setServiceArea={app.setHouseholdServiceArea}
          familySize={app.familySize}
          setFamilySize={app.setFamilySize}
        />
      )}
      {app.setupState === "no-vendor" && app.role === "vendor" && (
        <VendorOnboarding
          onSubmit={app.registerVendor}
          busy={app.busy}
          business={app.businessName}
          setBusiness={app.setBusinessName}
          contactName={app.vendorContactName}
          setContactName={app.setVendorContactName}
          phone={app.vendorPhone}
          setPhone={app.setVendorPhone}
          category={app.vendorCategory}
          setCategory={app.setVendorCategory}
          area={app.serviceArea}
          setArea={app.setServiceArea}
        />
      )}
      {app.setupState === "pending-vendor" && app.role === "vendor" && (
        <div className="pending-card">
          <div className="pending-symbol">
            <Clock3 size={22} />
          </div>
          <div>
            <span className="eyebrow">VENDOR VERIFICATION</span>
            <h2>Your application is in review</h2>
            <p>
              GoShop will verify your business before sending you household
              requests. You can close this page; we’ll update your account when
              review is complete.
            </p>
          </div>
          <span className="status-pill status-pending">Pending review</span>
        </div>
      )}
      {app.setupState === "admin-denied" && app.role === "admin" && (
        <div className="pending-card">
          <div className="pending-symbol">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span className="eyebrow">RESTRICTED WORKSPACE</span>
            <h2>Admin access is not assigned</h2>
            <p>
              An authorized operator must grant admin membership in the
              database. This account cannot grant itself access.
            </p>
          </div>
        </div>
      )}
      {(app.setupState === "ready" ||
        (app.role === "household" && app.hasHousehold)) && (
        <>
          {app.role === "household" ? (
            <HouseholdWorkspacePages
              key={app.session.user.id}
              tab={app.tab}
              setTab={app.setTab}
              loading={app.loading}
              householdKey={app.session.user.id}
              householdName={app.activeHouseholdName}
              requests={app.requests}
              quotes={app.quotes}
              orders={app.orders}
              openComposer={app.openMarketRequest}
              onUpload={() => app.listUploadRef.current?.click()}
              onVoice={app.startVoiceNote}
              onAccept={app.acceptQuote}
              onReject={app.rejectQuote}
              onPaymentMethod={app.selectPaymentMethod}
              onConfirm={app.confirmDelivery}
              onBasketDecision={app.decideBasketChange}
              busy={app.busy}
            />
          ) : app.role === "vendor" && app.tab !== "Overview" ? (
            <WorkspaceTabPage
              role="vendor"
              tab={app.tab}
              loading={app.loading}
              requests={app.requests}
              orders={app.orders}
              vendors={app.adminVendors}
              disputes={app.adminDisputes}
              busy={app.busy}
              onQuote={(request) => {
                app.setSelectedRequest(request);
                app.setQuoteLinePrices({});
                app.setQuoteUnavailable({});
                app.setQuoteEta("");
                app.setQuoteMessage("");
              }}
              onStatus={app.updateOrderStatus}
              onVerify={app.verifyVendor}
              onResolve={app.resolveDispute}
            />
          ) : app.role === "vendor" ? (
            <VendorDashboard
              loading={app.loading}
              requests={app.requests}
              orders={app.orders}
              business={app.vendorName}
              busy={app.busy}
              onStatus={app.updateOrderStatus}
              onBasketChange={app.requestBasketChange}
              onQuote={(request) => {
                app.setSelectedRequest(request);
                app.setQuoteLinePrices({});
                app.setQuoteUnavailable({});
                app.setQuoteEta("");
                app.setQuoteMessage("");
              }}
            />
          ) : app.role === "admin" && app.tab === "Accounts" ? (
            <AdminAccountsPage
              loading={app.loading && app.adminAccounts.length === 0}
              accounts={app.adminAccounts}
              nextPageToken={app.adminAccountsNextPageToken}
              busy={app.busy}
              onToggle={app.setAdminAccountDisabled}
              onRevoke={app.revokeAdminAccountSessions}
              onNextPage={app.loadMoreAdminAccounts}
            />
          ) : app.role === "admin" && app.tab !== "Overview" ? (
            <WorkspaceTabPage
              role="admin"
              tab={app.tab}
              loading={app.loading}
              requests={app.requests}
              orders={app.orders}
              vendors={app.adminVendors}
              disputes={app.adminDisputes}
              busy={app.busy}
              onQuote={() => {}}
              onStatus={app.updateOrderStatus}
              onVerify={app.verifyVendor}
              onResolve={app.resolveDispute}
            />
          ) : (
            <AdminDashboard
              loading={app.loading}
              orders={app.orders}
              vendors={app.adminVendors}
              disputes={app.adminDisputes}
              busy={app.busy}
              onVerify={app.verifyVendor}
              onResolve={app.resolveDispute}
            />
          )}
        </>
      )}
      <ShoppingRequestDialog
        open={app.composerOpen}
        onClose={() => app.setComposerOpen(false)}
        fileInputRef={app.listUploadRef}
        onUpload={app.handleListUpload}
        listText={app.listText}
        setListText={app.setListText}
        aiMessage={app.aiMessage}
        busy={app.busy}
        onInterpret={app.interpretList}
        parsedItems={app.parsedItems}
        budget={app.budget}
        setBudget={app.setBudget}
        onSubmit={app.submitRequest}
      />
      <QuoteDialog
        request={app.selectedRequest}
        onClose={() => app.setSelectedRequest(null)}
        busy={app.busy}
        quoteUnavailable={app.quoteUnavailable}
        setQuoteUnavailable={app.setQuoteUnavailable}
        quoteLinePrices={app.quoteLinePrices}
        setQuoteLinePrices={app.setQuoteLinePrices}
        quoteEta={app.quoteEta}
        setQuoteEta={app.setQuoteEta}
        quoteMessage={app.quoteMessage}
        setQuoteMessage={app.setQuoteMessage}
        quoteTotal={app.quoteTotal}
        onSubmit={app.submitQuote}
      />
    </WorkspaceFrame>
  );
}
