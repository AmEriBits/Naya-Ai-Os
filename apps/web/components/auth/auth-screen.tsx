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

export default function AuthScreen({
  email,
  setEmail,
  password,
  setPassword,
  onSubmit,
  busy,
  error,
  notice,
  onGoogle,
  onForgotPassword,
  onDemo,
}: {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  busy: boolean;
  error: string;
  notice: string;
  onGoogle: () => void;
  onForgotPassword: () => void;
  onDemo: (role?: "household" | "vendor") => void;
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
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Good to see you.</h2>
          <p>Sign in to your GoShop workspace or open the demo.</p>
          <div className="auth-workspace-actions" role="group" aria-label="Choose a workspace">
            <button type="button" onClick={() => onDemo("household")} disabled={busy}>
              <span className="auth-workspace-icon"><Home size={19} /></span>
              <span>Household</span>
              <small>Sign in as a household</small>
            </button>
            <button type="button" onClick={() => onDemo("vendor")} disabled={busy}>
              <span className="auth-workspace-icon"><Store size={19} /></span>
              <span>Vendor</span>
              <small>Sign in as a vendor</small>
            </button>
          </div>
          {notice && <div className="notice notice-success">{notice}</div>}
          {error && <div className="notice notice-error">{error}</div>}
          <form onSubmit={onSubmit}>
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
            <input
              className="text-input"
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="current-password"
              minLength={8}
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
          <div className="auth-provider-divider">OR</div>
          <button
            className="button button-light auth-google"
            type="button"
            onClick={onGoogle}
            disabled={busy}
          >
            <Globe2 size={16} /> Continue with Google
          </button>
          <p className="auth-invite-note">
            New to GoShop? <a href="/signup">Create an account</a>
          </p>
          <button
            className="button button-light auth-demo"
            type="button"
            onClick={() => onDemo()}
            disabled={busy}
          >
            <Sparkles size={16} /> Explore the investor demo
          </button>
          <div className="auth-security">
            <ShieldCheck size={15} /> Secured by your private GoShop workspace
          </div>
        </div>
      </div>
    </div>
  );
}
