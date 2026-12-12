"use client";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { parseMinor } from "../../../../packages/domain/src/commands";
type Totals = {
  currency: string;
  confirmed_minor: number;
  collections_minor: number;
  commitments_minor: number;
  actual_costs_minor: number;
};
type Departure = {
  id: string;
  title: string;
  capacity: number;
  confirmed_seats: number;
  starts_at: string;
};
type Refund = {
  id: string;
  target_name: string;
  target_kind: string;
  amount_minor: number;
  currency: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  requester: string;
  approver: string | null;
  created_at: string;
};
export default function Reports({ preview }: { preview: boolean }) {
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [requestNotice, setRequestNotice] = useState("");
  const [target, setTarget] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [reason, setReason] = useState("");
  const q = useQuery({
    queryKey: ["workspace", "reports"],
    enabled: !preview,
    queryFn: async () => {
      const r = await fetch("/api/reports");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to load reports");
      return d;
    },
  });
  const refundsQuery = useQuery({
    queryKey: ["workspace", "refunds"],
    enabled: !preview,
    queryFn: async () => {
      const r = await fetch("/api/finance");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to load refund requests");
      return d;
    },
  });
  const targetsQuery = useQuery({
    queryKey: ["workspace", "refund-targets"],
    enabled: !preview,
    queryFn: async () => {
      const [bookingsResponse, eventsResponse] = await Promise.all([
        fetch("/api/admin?module=bookings&size=100"),
        fetch("/api/admin?module=events&size=100"),
      ]);
      const bookings = await bookingsResponse.json();
      const events = await eventsResponse.json();
      if (!bookingsResponse.ok || !eventsResponse.ok)
        throw new Error("Unable to load refund targets");
      return {
        bookings: bookings.data?.rows || [],
        events: events.data?.rows || [],
      };
    },
  });
  const totals: Totals[] = q.data?.currencies || [],
    departures: Departure[] = q.data?.departures || [],
    refunds: Refund[] = refundsQuery.data?.refunds || [];
  const targetOptions = useMemo(
    () => [
      ...(targetsQuery.data?.bookings || [])
        .filter((row: Record<string, unknown>) => row.status === "confirmed")
        .map((row: Record<string, unknown>) => ({
          value: `tour:${row.id}`,
          label: `Tour · ${row.name || "Customer"} · ${row.title || "Booking"}`,
        })),
      ...(targetsQuery.data?.events || [])
        .filter((row: Record<string, unknown>) => row.status !== "cancelled")
        .map((row: Record<string, unknown>) => ({
          value: `event:${row.id}`,
          label: `Event · ${row.title || "Event project"}`,
        })),
    ],
    [targetsQuery.data],
  );
  async function decide(id: string, action: "refund.approve" | "refund.reject") {
    const r = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        key: crypto.randomUUID(),
        payload: { id },
      }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Unable to update refund request");
    await refundsQuery.refetch();
  }
  async function requestRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestBusy(true);
    setRequestError("");
    setRequestNotice("");
    try {
      const [kind, id] = target.split(":");
      const response = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "refund.request",
          key: crypto.randomUUID(),
          payload: {
            kind,
            id,
            amount_minor: parseMinor(amount),
            currency,
            reason,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to request refund");
      setAmount("");
      setReason("");
      setTarget("");
      setRequestNotice("Refund request created for finance approval.");
      await refundsQuery.refetch();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Unable to request refund");
    } finally {
      setRequestBusy(false);
    }
  }
  return (
    <section className="ws-panel ws-content-studio">
      <div className="ws-panel-title">
        <h2>Every figure, with a meaning.</h2>
        <button
          onClick={() => void q.refetch()}
          disabled={preview || q.isFetching}
        >
          Refresh
        </button>
      </div>
      <p>
        Separate currencies are never added together. This is an operational
        overview, not a statutory accounting report. Confirmed value excludes
        cancelled bookings and events; collections are recorded receipts;
        commitments and actual supplier costs remain distinct.
      </p>
      <small>
        {q.data?.updated_at
          ? `Calculated ${new Date(q.data.updated_at).toLocaleString()}`
          : "No connected report data"}
      </small>
      {q.error && (
        <p role="alert" className="ws-form-error">
          {q.error.message}
        </p>
      )}
      {refundsQuery.error && (
        <p role="alert" className="ws-form-error">
          {refundsQuery.error.message}
        </p>
      )}
      {targetsQuery.error && (
        <p role="alert" className="ws-form-error">
          {targetsQuery.error.message}
        </p>
      )}
      <div className="ws-content-grid">
        {totals.map((t) => (
          <article key={t.currency}>
            <h3>{t.currency}</h3>
            {[
              ["Confirmed value", t.confirmed_minor],
              ["Collections", t.collections_minor],
              ["Supplier commitments", t.commitments_minor],
              ["Actual costs", t.actual_costs_minor],
              ["Direct contribution", t.confirmed_minor - t.actual_costs_minor],
            ].map(([label, n]) => (
              <div className="ws-report-line" key={String(label)}>
                <span>{label}</span>
                <strong>
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: t.currency,
                  }).format(Number(n) / 100)}
                </strong>
              </div>
            ))}
            <p>
              Direct contribution = confirmed value − recorded actual supplier
              costs. It excludes overheads, tax treatment and refunds, which
              require the full finance workflow.
            </p>
          </article>
        ))}
      </div>
      <h3 className="ws-report-heading">Refund approval queue</h3>
      <p>
        Approval authorises a refund for processing; it does not confirm that a
        payment gateway has paid it. A different finance user must approve the
        request.
      </p>
      <div className="ws-task-list">
        {refunds.map((refund) => (
          <article key={refund.id}>
            <div>
              <strong>
                {refund.target_name} · {refund.target_kind} · {refund.currency}{" "}
                {(Number(refund.amount_minor) / 100).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </strong>
              <small>
                {refund.status} · Requested by {refund.requester} · {refund.reason}
              </small>
            </div>
            {refund.status === "pending" && !preview && (
              <div className="ws-content-actions">
                <button onClick={() => void decide(refund.id, "refund.approve")}>
                  Approve
                </button>
                <button onClick={() => void decide(refund.id, "refund.reject")}>
                  Reject
                </button>
              </div>
            )}
          </article>
        ))}
        {!refunds.length && (
          <p className="ws-form-note">
            {preview ? "Connect finance to review refund requests." : "No refund requests yet."}
          </p>
        )}
      </div>
      {!preview && (
        <form className="ws-refund-form" onSubmit={(event) => void requestRefund(event)}>
          <h4>Request a refund</h4>
          <p className="ws-form-note">
            Requests are limited to collected balances and require approval by a different finance user.
          </p>
          <div className="ws-form-grid">
            <label>
              Booking or event
              <select value={target} onChange={(event) => setTarget(event.target.value)} required>
                <option value="">Select a record…</option>
                {targetOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Amount
              <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" required />
            </label>
            <label>
              Currency
              <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
                {['INR', 'EUR', 'USD', 'AED'].map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="wide">
              Reason
              <textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={10} maxLength={1000} required rows={3} />
            </label>
          </div>
          {requestError && <p className="ws-form-error" role="alert">{requestError}</p>}
          {requestNotice && <p className="ws-form-note" role="status">{requestNotice}</p>}
          <button className="ws-button primary" disabled={requestBusy || targetsQuery.isPending}>
            {requestBusy ? "Submitting…" : "Create refund request"}
          </button>
        </form>
      )}
      <h3 className="ws-report-heading">Open departure capacity</h3>
      <p>
        Seat fill = confirmed seats ÷ planned capacity. Active holds remain
        visible in the departure queue.
      </p>
      <div className="ws-task-list">
        {departures.map((d) => (
          <article key={d.id}>
            <div>
              <strong>{d.title}</strong>
              <small>
                {new Date(d.starts_at).toLocaleDateString()} ·{" "}
                {d.confirmed_seats}/{d.capacity} seats
              </small>
            </div>
            <strong>
              {Math.round((d.confirmed_seats / d.capacity) * 100)}%
            </strong>
          </article>
        ))}
      </div>
      {!totals.length && !departures.length && (
        <p className="ws-form-note">
          {preview
            ? "Connect a finance account to calculate reports from shared records."
            : "There are no financial or departure records in scope yet."}
        </p>
      )}
    </section>
  );
}
