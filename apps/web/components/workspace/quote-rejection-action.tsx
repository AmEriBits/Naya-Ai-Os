"use client";

import { useState, type FormEvent } from "react";

export default function QuoteRejectionAction({
  quoteId,
  busy,
  isExpired,
  onReject,
}: {
  quoteId: string;
  busy: boolean;
  isExpired: boolean;
  onReject: (id: string, reason: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [reason, setReason] = useState("");
  const [otherReason, setOtherReason] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const detail = reason === "Other" ? otherReason.trim() : reason;
    if (!detail) return;
    onReject(quoteId, detail);
    setShowForm(false);
  }

  if (!showForm) {
    return (
      <button
        className="button quote-reject-trigger"
        type="button"
        disabled={busy}
        onClick={() => setShowForm(true)}
      >
        Pass on this quote
      </button>
    );
  }

  return (
    <form className="quote-rejection-form" onSubmit={submit}>
      <label>
        Why are you passing on this quote?
        <select
          className="text-input"
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        >
          <option value="">Choose a reason</option>
          {isExpired && <option value="Quote expired">Quote expired</option>}
          <option value="Price is over my budget">
            Price is over my budget
          </option>
          <option value="Items unavailable or substitutions not suitable">
            Items unavailable or substitutions not suitable
          </option>
          <option value="Delivery timing does not work">
            Delivery timing does not work
          </option>
          <option value="I chose another vendor">I chose another vendor</option>
          <option value="Vendor offer or terms are not suitable">
            Vendor offer or terms are not suitable
          </option>
          <option value="Other">Other</option>
        </select>
      </label>
      {reason === "Other" && (
        <label>
          Tell us a little more
          <input
            className="text-input"
            value={otherReason}
            onChange={(event) => setOtherReason(event.target.value)}
            maxLength={240}
            required
          />
        </label>
      )}
      <div className="quote-rejection-actions">
        <button
          className="button button-light"
          type="button"
          onClick={() => setShowForm(false)}
        >
          Keep quote
        </button>
        <button
          className="button quote-reject-confirm"
          type="submit"
          disabled={
            busy || !reason || (reason === "Other" && !otherReason.trim())
          }
        >
          Pass on vendor
        </button>
      </div>
    </form>
  );
}
