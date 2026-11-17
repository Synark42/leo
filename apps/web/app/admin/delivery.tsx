"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ClipboardList, MapPin, Users } from "lucide-react";
import { parseMinor } from "../../../../packages/domain/src/commands";
type Project = { id: string; title: string; kind: string };
type Task = {
  id: string;
  title: string;
  due_at: string | null;
  completed_at: string | null;
};
type Profile = { id: string; name: string };
type Staff = { id: string; name: string; starts_at: string; ends_at: string };
type Guest = { id: string; name: string; checked_in: boolean };
type Supplier = { id: string; name: string };
type Cost = {
  id: string;
  name: string;
  kind: string;
  amount_minor: number;
  currency: string;
  reference: string;
};
type Incident = { id: string; body: string; created_at: string };
type Data = {
  manager: boolean;
  finance: boolean;
  tasks: Task[];
  staff: Staff[];
  guests: Guest[];
  suppliers: Supplier[];
  costs: Cost[];
  profiles: Profile[];
  incidents: Incident[];
};
async function api(path: string, body?: unknown) {
  const r = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Delivery request failed");
  return d;
}
export default function Delivery({ preview }: { preview: boolean }) {
  const q = useQuery({
      queryKey: ["workspace", "delivery-index"],
      queryFn: () => api("/api/delivery"),
      enabled: !preview,
    }),
    cache = useQueryClient();
  const [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [section, setSection] = useState("tasks");
  const pending = useRef<{ serial: string; key: string } | null>(null);
  const projects: Project[] = q.data?.projects || [];
  const project = projects.find((p) => p.id === selected) || projects[0];
  const details = useQuery<Data>({
    queryKey: ["workspace", "delivery", project?.id],
    queryFn: () => api(`/api/delivery?id=${project.id}&kind=${project.kind}`),
    enabled: !!project && !preview,
  });
  const data = details.data;
  useEffect(() => {
    setError("");
    pending.current = null;
  }, [selected, section]);
  async function send(action: string, payload: unknown) {
    if (!project) return;
    setError("");
    setBusy(true);
    const serial = JSON.stringify({ project, action, payload });
    if (pending.current?.serial !== serial)
      pending.current = { serial, key: crypto.randomUUID() };
    try {
      await api("/api/delivery", {
        id: project.id,
        kind: project.kind,
        key: pending.current.key,
        command: { action, payload },
      });
      pending.current = null;
      await cache.invalidateQueries({ queryKey: ["workspace"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ws-panel ws-content-studio">
      <div className="ws-panel-title">
        <h2>People, plans & the day itself</h2>
        <ClipboardList size={22} />
      </div>
      <p>
        Assigned projects share tasks, staffing, guest check-in and incident
        history. Financial entries are restricted to finance. Check-in requires
        an active staff assignment or the project manager.
      </p>
      {preview ? (
        <div className="ws-content-empty">
          <MapPin size={35} />
          <h3>From the first plan to the last guest.</h3>
          <p>
            Connect the workspace to coordinate real departures and events.
            Field staff use this same responsive board with their assigned
            scope.
          </p>
        </div>
      ) : (
        <>
          <label className="ws-project-picker">
            Project
            <select
              value={project?.id || ""}
              onChange={(e) => setSelected(e.target.value)}
            >
              {!projects.length && (
                <option value="">No assigned projects</option>
              )}
              {projects.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.title} · {p.kind}
                </option>
              ))}
            </select>
          </label>
          <div className="ws-delivery-tabs">
            {[
              "tasks",
              "staff",
              "guests",
              "incidents",
              ...(data?.finance ? ["costs"] : []),
            ].map((s) => (
              <button
                className={section === s ? "active" : ""}
                key={s}
                onClick={() => setSection(s)}
              >
                {s}
              </button>
            ))}
          </div>
          {(error || q.error || details.error) && (
            <p className="ws-form-error" role="alert">
              {error || q.error?.message || details.error?.message}
            </p>
          )}
          {details.isFetching && (
            <p className="ws-form-note">Updating project…</p>
          )}
          {data && (
            <div className="ws-delivery-body">
              {section === "tasks" ? (
                <>
                  <div className="ws-task-list">
                    {data.tasks.map((t) => (
                      <article key={t.id}>
                        <CheckCircle2 size={20} />
                        <div>
                          <strong>{t.title}</strong>
                          <small>
                            {t.due_at
                              ? new Date(t.due_at).toLocaleString()
                              : "No deadline"}{" "}
                            · {t.completed_at ? "Completed" : "Open"}
                          </small>
                        </div>
                        <button
                          disabled={busy || !!t.completed_at}
                          onClick={() =>
                            void send("task.complete", { id: t.id })
                          }
                        >
                          {t.completed_at ? "Done" : "Complete"}
                        </button>
                      </article>
                    ))}
                  </div>
                  {data.manager && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void send("task.create", {
                          title: f.get("title"),
                          due_at: f.get("due")
                            ? new Date(String(f.get("due"))).toISOString()
                            : "",
                        });
                      }}
                    >
                      <h3>Add the next milestone</h3>
                      <label>
                        Task
                        <input name="title" required maxLength={200} />
                      </label>
                      <label>
                        Due (local time)
                        <input name="due" type="datetime-local" />
                      </label>
                      <button disabled={busy} className="ws-button primary">
                        Add task
                      </button>
                    </form>
                  )}
                </>
              ) : section === "staff" ? (
                <>
                  <div className="ws-task-list">
                    {data.staff.map((s) => (
                      <article key={s.id}>
                        <Users size={20} />
                        <div>
                          <strong>{s.name}</strong>
                          <small>
                            {new Date(s.starts_at).toLocaleString()} —{" "}
                            {new Date(s.ends_at).toLocaleString()}
                          </small>
                        </div>
                      </article>
                    ))}
                  </div>
                  {data.manager && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void send("staff.assign", {
                          profile_id: f.get("profile"),
                          starts_at: new Date(
                            String(f.get("starts")),
                          ).toISOString(),
                          ends_at: new Date(
                            String(f.get("ends")),
                          ).toISOString(),
                        });
                      }}
                    >
                      <h3>Assign a staff member</h3>
                      <p>
                        Overlapping assignments for the same person are rejected
                        by the database.
                      </p>
                      <label>
                        Team member
                        <select name="profile" required>
                          {data.profiles.map((p) => (
                            <option value={p.id} key={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Starts
                        <input type="datetime-local" name="starts" required />
                      </label>
                      <label>
                        Ends
                        <input type="datetime-local" name="ends" required />
                      </label>
                      <button className="ws-button primary" disabled={busy}>
                        Assign staff
                      </button>
                    </form>
                  )}
                </>
              ) : section === "guests" ? (
                <>
                  <div className="ws-task-list">
                    {data.guests.map((g) => (
                      <article key={g.id}>
                        <Users size={20} />
                        <div>
                          <strong>{g.name}</strong>
                          <small>
                            {g.checked_in ? "Checked in" : "Awaiting arrival"}
                          </small>
                        </div>
                        <button
                          disabled={busy || g.checked_in}
                          onClick={() => void send("checkin", { id: g.id })}
                        >
                          {g.checked_in ? "Arrived" : "Check in"}
                        </button>
                      </article>
                    ))}
                  </div>
                  {data.manager && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void send("guest.create", {
                          name: new FormData(e.currentTarget).get("name"),
                        });
                      }}
                    >
                      <h3>Add guest to manifest</h3>
                      <label>
                        Name
                        <input required name="name" maxLength={120} />
                      </label>
                      <button className="ws-button primary" disabled={busy}>
                        Add guest
                      </button>
                    </form>
                  )}
                </>
              ) : section === "incidents" ? (
                <>
                  <div className="ws-task-list">
                    {data.incidents.map((i) => (
                      <article key={i.id}>
                        <div>
                          <strong>{i.body}</strong>
                          <small>
                            {new Date(i.created_at).toLocaleString()}
                          </small>
                        </div>
                      </article>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void send("incident", {
                        body: new FormData(e.currentTarget).get("body"),
                      });
                    }}
                  >
                    <h3>Record an incident</h3>
                    <p>
                      Record essential details only. Contact the duty team
                      directly for urgent assistance.
                    </p>
                    <label>
                      Details
                      <textarea
                        name="body"
                        required
                        maxLength={2000}
                        rows={4}
                      />
                    </label>
                    <button className="ws-button primary" disabled={busy}>
                      Save incident
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <div className="ws-task-list">
                    {data.costs.map((c) => (
                      <article key={c.id}>
                        <div>
                          <strong>
                            {c.name} · {c.kind}
                          </strong>
                          <small>
                            {c.reference} ·{" "}
                            {new Intl.NumberFormat("en-IN", {
                              style: "currency",
                              currency: c.currency,
                            }).format(c.amount_minor / 100)}
                          </small>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="ws-cost-forms">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void send("supplier.create", {
                          name: f.get("name"),
                          service: f.get("service"),
                        });
                      }}
                    >
                      <h3>Supplier directory</h3>
                      <label>
                        Supplier name
                        <input name="name" maxLength={200} required />
                      </label>
                      <label>
                        Service
                        <input name="service" maxLength={500} required />
                      </label>
                      <button className="ws-button" disabled={busy}>
                        Add supplier
                      </button>
                    </form>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        try {
                          const amount = parseMinor(String(f.get("amount")));
                          void send("cost.record", {
                            supplier_id: f.get("supplier"),
                            reference: f.get("reference"),
                            kind: f.get("kind"),
                            amount_minor: amount,
                            currency: f.get("currency"),
                          });
                        } catch (e) {
                          setError(
                            e instanceof Error ? e.message : "Check amount",
                          );
                        }
                      }}
                    >
                      <h3>Record a supplier cost</h3>
                      <label>
                        Supplier
                        <select name="supplier" required>
                          {data.suppliers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Type
                        <select name="kind">
                          <option value="commitment">
                            Approved commitment
                          </option>
                          <option value="actual">Actual cost</option>
                        </select>
                      </label>
                      <label>
                        Unique reference
                        <input name="reference" maxLength={100} required />
                      </label>
                      <label>
                        Amount
                        <input name="amount" inputMode="decimal" required />
                      </label>
                      <label>
                        Currency
                        <select name="currency">
                          {["INR", "USD", "EUR", "AED"].map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                      <p>
                        Commitments and actuals are separate measures. Recording
                        a cost does not send money.
                      </p>
                      <button className="ws-button primary" disabled={busy}>
                        Record cost
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
