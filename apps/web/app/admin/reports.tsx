"use client";
import { useQuery } from "@tanstack/react-query";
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
export default function Reports({ preview }: { preview: boolean }) {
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
  const totals: Totals[] = q.data?.currencies || [],
    departures: Departure[] = q.data?.departures || [];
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
