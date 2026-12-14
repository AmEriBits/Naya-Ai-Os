import type { FormEvent } from "react";

import {
  ArrowRight,
  Globe2,
  Home,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import GoShopBrand from "@/components/ui/goshop-brand";
import PasswordField from "./password-field";

export default function AuthScreen({
  email,
  setEmail,
  password,
  setPassword,
  signInRole,
  setSignInRole,
  vendorBusinessName,
  setVendorBusinessName,
  onSubmit,
  busy,
  error,
  notice,
  onGoogle,
  onForgotPassword,
  onCreateAccount,
  adminMode = false,
}: {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  signInRole: "household" | "vendor";
  setSignInRole: (v: "household" | "vendor") => void;
  vendorBusinessName: string;
  setVendorBusinessName: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  busy: boolean;
  error: string;
  notice: string;
  onGoogle: () => void;
  onForgotPassword: () => void;
  onCreateAccount: (role: "household" | "vendor") => void;
  adminMode?: boolean;
}) {
  return (
    <div className="auth-screen">
      <div className="auth-side">
        <a href="#top" className="brand">
          <GoShopBrand />
        </a>
        <div className="auth-message">
          <span className="eyebrow">A LITTLE MORE ROOM TO BREATHE</span>
          <h1>
            Home life,
            <br />
            held together.
          </h1>
          <p>
            Your trusted people, everyday requests, and the details that make a
            household work — in one calm place.
          </p>
          <div className="auth-note">
            <span className="auth-note-icon">
              <Sparkles size={16} />
            </span>
            <span>
              AI helps you make sense of a list.
              <br />
              <strong>You make the decisions.</strong>
            </span>
          </div>
        </div>
        <div className="auth-side-caption">
          Thoughtfully made for the way we live.
        </div>
      </div>
      <div className="auth-main">
        <div className="auth-form-wrap">
          <span className="eyebrow">
            {adminMode ? "RESTRICTED ADMIN ACCESS" : "WELCOME BACK"}
          </span>
          <h2>{adminMode ? "Admin sign in." : "Good to see you."}</h2>
          <p>
            {adminMode
              ? "Use your GoShop operator account to continue."
              : "Sign in, or create a household or vendor account."}
          </p>
          {!adminMode && (
            <div
              className="auth-workspace-actions"
              role="group"
              aria-label="Choose a workspace"
            >
              <button
                type="button"
                onClick={() => onCreateAccount("household")}
                disabled={busy}
              >
                <span className="auth-workspace-icon">
                  <Home size={19} />
                </span>
                <span>Create household account</span>
                <small>Start a household workspace</small>
              </button>
              <button
                type="button"
                onClick={() => onCreateAccount("vendor")}
                disabled={busy}
              >
                <span className="auth-workspace-icon">
                  <Store size={19} />
                </span>
                <span>Create vendor account</span>
                <small>Apply to serve local households</small>
              </button>
            </div>
          )}
          {notice && (
            <div className="notice notice-success" role="status" aria-live="polite">
              {notice}
            </div>
          )}
          {error && <div className="notice notice-error">{error}</div>}
          {busy && (
            <div className="auth-progress" role="status" aria-live="polite">
              <LoaderCircle className="spin" size={15} />
              Signing in and preparing your workspace…
            </div>
          )}
          {!adminMode && (
            <>
              <div className="auth-signin-role-label">Sign in to your</div>
              <div
                className="auth-signin-role"
                role="group"
                aria-label="Sign in as"
              >
                <button
                  type="button"
                  className={signInRole === "household" ? "selected" : ""}
                  aria-pressed={signInRole === "household"}
                  onClick={() => setSignInRole("household")}
                  disabled={busy}
                >
                  <Home size={15} /> Household
                </button>
                <button
                  type="button"
                  className={signInRole === "vendor" ? "selected" : ""}
                  aria-pressed={signInRole === "vendor"}
                  onClick={() => setSignInRole("vendor")}
                  disabled={busy}
                >
                  <Store size={15} /> Vendor
                </button>
              </div>
            </>
          )}
          <form onSubmit={onSubmit}>
            {!adminMode && signInRole === "vendor" && (
              <>
                <label
                  className="field-label"
                  htmlFor="auth-vendor-business-name"
                >
                  Registered business name
                </label>
                <input
                  className="text-input"
                  id="auth-vendor-business-name"
                  value={vendorBusinessName}
                  onChange={(event) =>
                    setVendorBusinessName(event.target.value)
                  }
                  placeholder="Enter the exact name used at signup"
                  autoComplete="organization"
                  required
                />
              </>
            )}
            <label className="field-label" htmlFor="auth-email">
              Email address
            </label>
            <input
              className="text-input"
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            <label className="field-label" htmlFor="auth-password">
              Password
            </label>
            <PasswordField
              id="auth-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="current-password"
              required
            />
            <button
              className="auth-forgot-password"
              type="button"
              onClick={onForgotPassword}
              disabled={busy}
            >
              Forgot password?
            </button>
            <button
              className="button button-primary auth-submit"
              type="submit"
              disabled={busy}
            >
              {busy ? <LoaderCircle className="spin" size={16} /> : null}
              Sign in securely <ArrowRight size={16} />
            </button>
          </form>
          {!adminMode && (
            <>
              <div className="auth-provider-divider">OR</div>
              <button
                className="button button-light auth-google"
                type="button"
                onClick={onGoogle}
                disabled={busy}
              >
                <Globe2 size={16} /> Continue with Google
              </button>
            </>
          )}
          {!adminMode && (
            <p className="auth-invite-note">
              New to GoShop? <a href="/signup">Create an account</a>
            </p>
          )}
          {adminMode && (
            <p className="auth-invite-note">
              <a href="/login">Return to GoShop sign in</a>
            </p>
          )}
          <div className="auth-security">
            <ShieldCheck size={15} /> Secured by your private GoShop workspace
          </div>
        </div>
      </div>
    </div>
  );
}
