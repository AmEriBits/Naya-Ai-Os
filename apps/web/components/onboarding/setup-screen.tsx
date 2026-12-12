import {
  ArrowRight,
  Check,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
} from "lucide-react";
import GoShopBrand from "@/components/ui/goshop-brand";

export default function SetupScreen({
  onDemo,
  onBack,
}: {
  onDemo: () => void;
  onBack: () => void;
}) {
  return (
    <div className="setup-screen">
      <button className="setup-back" onClick={onBack}>
        ← Back to GoShop
      </button>
      <div className="setup-panel">
        <a href="/" className="brand setup-brand">
          <GoShopBrand />
        </a>
        <div className="setup-illustration">
          <div className="setup-glow" />
          <div className="setup-orbit orbit-one" />
          <div className="setup-orbit orbit-two" />
          <div className="setup-center">
            <Sparkles size={34} />
          </div>
          <div className="float-card float-one">
            <ShoppingBasket size={17} />
            <span>Your home, in rhythm</span>
          </div>
          <div className="float-card float-two">
            <ShieldCheck size={16} />
            <span>Built on trust</span>
          </div>
        </div>
        <span className="eyebrow">ONE CALMER HOME</span>
        <h1>
          More breathing room
          <br />
          starts here.
        </h1>
        <p>
          GoShop brings your household requests, trusted local vendors, and
          everyday coordination into one thoughtful space.
        </p>
        <div className="setup-steps">
          <div>
            <span>01</span> Open the seeded household workspace
          </div>
          <div>
            <span>02</span> Review requests, quotes, and orders
          </div>
          <div>
            <span>03</span> Try the end-to-end demo flow
          </div>
        </div>
        <div className="setup-callout">
          <ShieldCheck size={17} />
          <span>
            The demo uses browser-local data for an investor walkthrough.
            Production accounts and real vendor activity remain separate.
          </span>
        </div>
      </div>
      <div className="setup-side">
        <div className="setup-side-card">
          <span className="eyebrow">GETTING STARTED</span>
          <h2>Open the GoShop investor demo</h2>
          <p>
            Start with a populated household workspace. Demo data stays in this
            browser and is designed for an end-to-end investor walkthrough.
          </p>
          <div className="code-card">
            <div>
              <i />
              <i />
              <i />
              <span>.env.local</span>
            </div>
            <code>
              NEXT_PUBLIC_SUPABASE_URL=https://…supabase.co
              <br />
              NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ…
            </code>
          </div>
          <div className="setup-checklist">
            <div>
              <Check size={15} />
              <span>Private household data protected by RLS</span>
            </div>
            <div>
              <Check size={15} />
              <span>Server-verified vendor quotes</span>
            </div>
            <div>
              <Check size={15} />
              <span>AI list interpretation with human review</span>
            </div>
          </div>
          <button
            className="button button-primary local-preview-cta"
            onClick={onDemo}
          >
            Try the GoShop demo <ArrowRight size={15} />
          </button>
          <p className="local-preview-copy">
            Seeded household, request, quote, and order data. No real account,
            payment, or vendor network is connected.
          </p>
          <p className="setup-foot">
            Real Supabase setup and authentication remain documented for the
            production phase.
          </p>
        </div>
        <div className="setup-side-footer">
          GoShop is designed around trust, clarity, and the people who make a
          home.
        </div>
      </div>
    </div>
  );
}
