"use client";
import AccessibleDialog from "../components/accessible-dialog";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  Headphones,
  LogOut,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import "./portal.css";
type Booking = {
  id: string;
  title: string;
  status: string;
  seats?: number;
  guests?: number;
  scope: string;
  starts_at?: string;
  value_minor: number;
  collected_minor: number;
  currency: string;
};
type Case = {
  id: string;
  subject: string;
  priority: string;
  status: string;
  messages: { id: string; body: string; mine: boolean; created_at: string }[];
};
type Quote = {
  id: string;
  kind: string;
  version: number;
  version_id: string;
  total_minor: number;
  currency: string;
  people: number;
  expires_at: string;
  scope: string;
  title?: string;
  starts_at?: string;
};
type Data = {
  bookings: Booking[];
  events: Booking[];
  cases: Case[];
  quotes: Quote[];
};
async function api(path: string, body?: unknown, method?: string) {
  const r = await fetch(path, {
    method: method || (body ? "POST" : "GET"),
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Request failed");
  return d;
}
const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    n / 100,
  );
export default function Portal() {
  const [user, setUser] = useState<{ display_name: string } | null>(null),
    [data, setData] = useState<Data>({
      bookings: [],
      events: [],
      cases: [],
      quotes: [],
    }),
    [tab, setTab] = useState("journeys"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [dialog, setDialog] = useState<{
      kind: string;
      record: Booking;
      action: string;
    } | null>(null);
  const epoch = useRef(0),
    retry = useRef<{ serial: string; key: string } | null>(null);
  async function load() {
    const version = epoch.current;
    const d = await api("/api/customer");
    if (version === epoch.current) setData(d);
  }
  useEffect(() => {
    let alive = true;
    api("/api/customer/auth")
      .then(async (d) => {
        if (alive) {
          setUser(d.user);
          const records = await api("/api/customer");
          if (alive) setData(records);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const d = await api("/api/customer/auth", {
        email: f.get("email"),
        password: f.get("password"),
      });
      setUser(d.user);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    setError("");
    try {
      await api("/api/customer/auth", undefined, "DELETE");
      epoch.current++;
      setUser(null);
      setData({ bookings: [], events: [], cases: [], quotes: [] });
      setDialog(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign out");
    } finally {
      setBusy(false);
    }
  }
  async function send(action: string, payload: unknown) {
    setError("");
    setNotice("");
    setBusy(true);
    const serial = JSON.stringify({ action, payload });
    if (retry.current?.serial !== serial)
      retry.current = { serial, key: crypto.randomUUID() };
    try {
      await api("/api/customer", { action, payload, key: retry.current.key });
      await load();
      setDialog(null);
      setNotice(
        action === "quote.accept"
          ? "Your acceptance was recorded. Leo will now confirm the next steps."
          : action === "review"
          ? "Thank you. Your review is awaiting moderation."
          : "Your message has been saved to the support workspace.",
      );
      retry.current = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="customer-portal">
      <aside className="cp-sidebar">
        <a className="cp-brand" href="/">
          leo<span>MY NEXT CHAPTER</span>
        </a>
        <nav>
          {[
            ["journeys", "My journeys", Compass],
            ["events", "My celebrations", CalendarDays],
            ["quotes", "Review a quote", CheckCircle2],
            ["support", "Support", Headphones],
          ].map(([key, label, Icon]) => (
            <button
              key={String(key)}
              className={tab === key ? "active" : ""}
              aria-current={tab === key ? "page" : undefined}
              onClick={() => setTab(String(key))}
            >
              <Icon size={18} />
              {String(label)}
            </button>
          ))}
        </nav>
        <div className="cp-help">
          <ShieldCheck size={22} />
          <strong>Your plans. Your space.</strong>
          <p>Only bookings and events linked to your account appear here.</p>
          <a href="/">
            Back to Leo <ArrowUpRight size={14} />
          </a>
        </div>
        {user && (
          <button
            className="cp-logout"
            onClick={() => void logout()}
            disabled={busy}
          >
            <LogOut size={16} />
            Sign out
          </button>
        )}
      </aside>
      <div className="cp-main">
        <header>
          <span>LEO / {tab.toUpperCase()}</span>
          <a href="/">
            Explore something new <ArrowUpRight size={15} />
          </a>
        </header>
        <main>
          <div className="cp-heading">
            <div className="eyebrow rust">YOUR NEXT CHAPTER, ALL TOGETHER</div>
            <h1>
              {user
                ? `Welcome back, ${user.display_name.split(" ")[0]}.`
                : "Good journeys start here."}
            </h1>
            <p>
              Your itinerary, shared plans and a conversation with the people
              taking care of the details.
            </p>
          </div>
          {error && (
            <div role="alert" className="cp-alert">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="cp-notice">
              <CheckCircle2 size={17} />
              {notice}
            </div>
          )}
          {loading ? (
            <p>Checking your session…</p>
          ) : !user ? (
            <div className="cp-signin-grid">
              <section className="cp-login">
                <Compass size={30} />
                <h2>A little closer to your next adventure.</h2>
                <p>
                  Sign in using the account Leo prepared for your booking.
                  Contact the team if you need access or account recovery.
                </p>
                <form onSubmit={login}>
                  <label>
                    Email
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={200}
                    />
                  </label>
                  <label>
                    Password
                    <input
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      maxLength={1000}
                    />
                  </label>
                  <button disabled={busy}>
                    {busy ? "Signing in…" : "Open my journeys"}
                    <ArrowUpRight size={18} />
                  </button>
                </form>
                <p>For account help, use the Leo assistant or contact the team through the approved staging support channel.</p>
              </section>
              <div className="cp-landscape">
                <span>
                  Somewhere new.
                  <br />
                  <em>Something unforgettable.</em>
                </span>
              </div>
            </div>
          ) : tab === "support" ? (
            <section className="cp-support">
              <div className="cp-section-title">
                <h2>A conversation, not a ticket number.</h2>
                <button
                  onClick={() => void load().catch((e) => setError(e.message))}
                  disabled={busy}
                >
                  Refresh
                </button>
              </div>
              <p>
                For a new case, choose “Ask for help” on your booking. For
                urgent travel assistance, use the duty contact shared in your
                confirmed itinerary; this inbox does not guarantee an immediate
                response.
              </p>
              {data.cases.map((c) => (
                <article className="cp-case" key={c.id}>
                  <div className="cp-section-title">
                    <h3>{c.subject}</h3>
                    <span className="cp-status">
                      {c.status} · {c.priority}
                    </span>
                  </div>
                  <div className="cp-messages">
                    {c.messages.map((m) => (
                      <div key={m.id} className={m.mine ? "mine" : ""}>
                        <small>
                          {m.mine ? "You" : "Leo team"} ·{" "}
                          {new Date(m.created_at).toLocaleString()}
                        </small>
                        <p>{m.body}</p>
                      </div>
                    ))}
                  </div>
                  {c.status === "open" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void send("support.reply", {
                          id: c.id,
                          body: f.get("body"),
                        });
                      }}
                    >
                      <label className="cp-sr-only" htmlFor={`reply-${c.id}`}>
                        Reply to {c.subject}
                      </label>
                      <textarea
                        id={`reply-${c.id}`}
                        name="body"
                        required
                        maxLength={2000}
                        placeholder="Add a little more detail…"
                      />
                      <button disabled={busy}>
                        Send reply <MessageSquare size={15} />
                      </button>
                    </form>
                  )}
                </article>
              ))}
              {!data.cases.length && (
                <Empty
                  title="A direct line to the team."
                  text="No support cases are linked to your account yet."
                />
              )}
            </section>
          ) : tab === "quotes" ? (
            <section className="cp-support">
              <div className="cp-section-title">
                <h2>Review the details together.</h2>
                <button
                  onClick={() => void load().catch((e) => setError(e.message))}
                  disabled={busy}
                >
                  Refresh
                </button>
              </div>
              <p>
                Review the latest version carefully. Acceptance creates the
                linked booking or event project; it does not collect a payment.
              </p>
              {data.quotes.map((quote) => {
                const expired = new Date(quote.expires_at) <= new Date();
                return (
                  <article className="cp-case" key={quote.id}>
                    <div className="cp-section-title">
                      <h3>
                        {quote.title ||
                          (quote.kind === "event" ? "Event project" : "Your journey")}
                      </h3>
                      <span className="cp-status">Version {quote.version}</span>
                    </div>
                    <div className="cp-payment">
                      <div>
                        <small>Total</small>
                        <strong>{money(quote.total_minor, quote.currency)}</strong>
                      </div>
                      <div>
                        <small>Travellers / guests</small>
                        <strong>{quote.people}</strong>
                      </div>
                      <div>
                        <small>Expires</small>
                        <strong>{new Date(quote.expires_at).toLocaleDateString()}</strong>
                      </div>
                    </div>
                    <details open>
                      <summary>Scope and terms</summary>
                      <div className="cp-scope">{quote.scope}</div>
                    </details>
                    {expired ? (
                      <p className="cp-payment-note">
                        This quote has expired. Ask Leo for a new version.
                      </p>
                    ) : (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          void send("quote.accept", {
                            id: quote.id,
                            version_id: quote.version_id,
                            acceptance_note: form.get("acceptance_note"),
                          });
                        }}
                      >
                        <label>
                          Acceptance note
                          <textarea
                            name="acceptance_note"
                            minLength={10}
                            maxLength={1000}
                            required
                            placeholder="I confirm the quoted scope and would like Leo to proceed."
                          />
                        </label>
                        <button disabled={busy}>
                          Accept quote <CheckCircle2 size={16} />
                        </button>
                      </form>
                    )}
                  </article>
                );
              })}
              {!data.quotes.length && (
                <Empty
                  title="Nothing to review yet."
                  text="Leo will show your latest quote here when it is ready."
                />
              )}
            </section>
          ) : (
            <div className="cp-bookings">
              {(tab === "events" ? data.events : data.bookings).map((b) => (
                <article className="cp-booking" key={b.id}>
                  <div className="cp-booking-top">
                    <span className="cp-status">{b.status}</span>
                    <small>REF / {b.id.slice(0, 8).toUpperCase()}</small>
                  </div>
                  <MapPin size={25} />
                  <h2>{b.title}</h2>
                  <div className="cp-trip-facts">
                    {b.starts_at && (
                      <span>
                        <CalendarDays size={16} />
                        {new Date(b.starts_at).toLocaleDateString(undefined, {
                          dateStyle: "long",
                        })}
                      </span>
                    )}
                    <span>
                      {b.seats || b.guests}{" "}
                      {tab === "events" ? "guests" : "travellers"}
                    </span>
                  </div>
                  <details>
                    <summary>Your confirmed scope & itinerary</summary>
                    <div className="cp-scope">{b.scope}</div>
                  </details>
                  <div className="cp-payment">
                    <div>
                      <small>Confirmed value</small>
                      <strong>{money(b.value_minor, b.currency)}</strong>
                    </div>
                    <div>
                      <small>Recorded collections</small>
                      <strong>{money(b.collected_minor, b.currency)}</strong>
                    </div>
                    <div>
                      <small>Outstanding balance</small>
                      <strong>
                        {money(b.value_minor - b.collected_minor, b.currency)}
                      </strong>
                    </div>
                  </div>
                  <p className="cp-payment-note">
                    Collections reflect Leo’s records. Ask the team for an
                    approved payment link; no payment is collected on this page.
                  </p>
                  <div className="cp-actions">
                    <button
                      onClick={() => {
                        retry.current = null;
                        setError("");
                        setDialog({
                          kind: tab === "events" ? "event" : "tour",
                          record: b,
                          action: "support.create",
                        });
                      }}
                    >
                      <Headphones size={16} />
                      Ask for help
                    </button>
                    <button
                      onClick={() => {
                        retry.current = null;
                        setError("");
                        setDialog({
                          kind: tab === "events" ? "event" : "tour",
                          record: b,
                          action: "review",
                        });
                      }}
                    >
                      <Star size={16} />
                      Share feedback
                    </button>
                    <button onClick={() => window.print()}>
                      Print itinerary ↗
                    </button>
                  </div>
                </article>
              ))}
              {!(tab === "events" ? data.events : data.bookings).length && (
                <Empty
                  title={
                    tab === "events"
                      ? "A moment worth planning."
                      : "Your next chapter is on its way."
                  }
                  text="No records are linked to this account yet. Ask Leo to confirm your booking and portal access."
                />
              )}
            </div>
          )}
        </main>
      </div>
      {dialog && (
        <AccessibleDialog
          title={dialog.action === "review" ? "Share feedback" : "Ask for help"}
          overlayClass="cp-overlay"
          className="customer-portal cp-dialog"
          onClose={() => {
            if (!busy) setDialog(null);
          }}
        >
          <button
            className="cp-close"
            aria-label="Close"
            onClick={() => setDialog(null)}
            disabled={busy}
          >
            <X />
          </button>
          <span className="eyebrow rust">{dialog.record.title}</span>
          <h2 id="cp-dialog-title">
            {dialog.action === "review"
              ? "How was your experience?"
              : "What can we help with?"}
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void send(
                dialog.action,
                dialog.action === "review"
                  ? {
                      id: dialog.record.id,
                      kind: dialog.kind,
                      display_name: f.get("name"),
                      rating: Number(f.get("rating")),
                      body: f.get("body"),
                    }
                  : {
                      id: dialog.record.id,
                      kind: dialog.kind,
                      subject: f.get("subject"),
                      priority: f.get("priority"),
                    },
              );
            }}
          >
            {dialog.action === "review" ? (
              <>
                <label>
                  Public display name
                  <input
                    name="name"
                    required
                    maxLength={100}
                    defaultValue={user?.display_name.split(" ")[0]}
                  />
                </label>
                <label>
                  Rating
                  <select name="rating">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option value={n} key={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Your honest feedback
                  <textarea
                    name="body"
                    required
                    minLength={10}
                    maxLength={2000}
                  />
                </label>
                <p>
                  Reviews open after the experience and are moderated before
                  publication. Your display name and feedback will be public if
                  approved.
                </p>
                <label className="cp-consent">
                  <input type="checkbox" required />I agree to publish this
                  feedback with my display name.
                </label>
              </>
            ) : (
              <>
                <label>
                  How can we help?
                  <textarea name="subject" required maxLength={500} />
                </label>
                <label>
                  Priority
                  <select name="priority">
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </label>
                <p>
                  For urgent assistance during travel, also use your confirmed
                  duty contact.
                </p>
              </>
            )}
            {error && (
              <p role="alert" className="cp-alert">
                {error}
              </p>
            )}
            <button disabled={busy}>
              {busy ? "Saving…" : "Send to Leo"}
              <ArrowUpRight size={17} />
            </button>
          </form>
        </AccessibleDialog>
      )}
    </div>
  );
}
function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="cp-empty">
      <Compass size={42} />
      <h2>{title}</h2>
      <p>{text}</p>
      <a href="/#journeys">
        Find inspiration <ArrowUpRight size={16} />
      </a>
    </div>
  );
}
