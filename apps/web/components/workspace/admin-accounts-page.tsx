import {
  Ban,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import LoadingRows from "@/components/ui/loading-rows";
import type { AdminAccount } from "@/app/lib/workspace-types";

export default function AdminAccountsPage({
  loading,
  accounts,
  nextPageToken,
  busy,
  onToggle,
  onRevoke,
  onNextPage,
}: {
  loading: boolean;
  accounts: AdminAccount[];
  nextPageToken: string | null;
  busy: boolean;
  onToggle: (account: AdminAccount) => void;
  onRevoke: (account: AdminAccount) => void;
  onNextPage: () => void;
}) {
  return (
    <section className="vendor-queue panel admin-accounts-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">ACCOUNT CONTROL</span>
          <h3>GoShop user accounts</h3>
          <p>
            Firebase account activity, verification state, and access controls.
          </p>
        </div>
        <span className="status-pill status-verified">
          {accounts.length} loaded
        </span>
      </div>
      {loading ? (
        <LoadingRows />
      ) : accounts.length === 0 ? (
        <p className="ops-empty">No Firebase accounts were returned.</p>
      ) : (
        <div className="ops-list">
          {accounts.map((account) => (
            <article className="ops-row admin-account-row" key={account.uid}>
              <span className="admin-account-avatar">
                <UserRound size={18} />
              </span>
              <div className="ops-main">
                <strong>
                  {account.displayName || account.email || "Unnamed account"}
                </strong>
                <span>
                  {account.email || "No email"} · Created{" "}
                  {account.createdAt
                    ? new Date(account.createdAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "date unavailable"}
                </span>
                <small>
                  {account.lastSignInAt
                    ? `Last sign-in ${new Date(account.lastSignInAt).toLocaleString("en-NG")}`
                    : "No sign-in recorded"}{" "}
                  ·{" "}
                  {account.emailVerified
                    ? "Email verified"
                    : "Email unverified"}
                </small>
              </div>
              <div className="admin-account-controls">
                <span
                  className={`status-pill ${account.disabled ? "status-account-disabled" : "status-account-active"}`}
                >
                  {account.disabled ? "Disabled" : "Active"}
                </span>
                <button
                  className="button button-light"
                  disabled={busy}
                  onClick={() => onRevoke(account)}
                  title="Revoke refresh sessions"
                >
                  <RotateCcw size={14} /> Revoke sessions
                </button>
                <button
                  className={`button ${account.disabled ? "button-primary" : "button-light"}`}
                  disabled={busy}
                  onClick={() => onToggle(account)}
                >
                  {account.disabled ? (
                    <>
                      <CheckCircle2 size={14} /> Restore access
                    </>
                  ) : (
                    <>
                      <Ban size={14} /> Disable
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {nextPageToken && (
        <button
          className="button button-light admin-account-more"
          disabled={busy || loading}
          onClick={onNextPage}
        >
          <ShieldCheck size={14} /> Load more accounts
        </button>
      )}
    </section>
  );
}
