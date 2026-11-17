"use client";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Headphones, Send } from "lucide-react";
type Case = {
  id: string;
  name: string;
  subject: string;
  priority: string;
  status: string;
  messages: { id: string; actor: string; body: string; created_at: string }[];
};
async function request(body?: unknown) {
  const r = await fetch("/api/support", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Support request failed");
  return d;
}
export default function SupportInbox({ preview }: { preview: boolean }) {
  const q = useQuery({
      queryKey: ["workspace", "support-threads"],
      queryFn: () => request(),
      enabled: !preview,
      refetchInterval: preview ? false : 15000,
    }),
    cache = useQueryClient();
  const [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const retry = useRef<{ serial: string; key: string } | null>(null);
  const cases: Case[] = q.data?.cases || [];
  const current = cases.find((c) => c.id === selected) || cases[0];
  async function send(action: string, payload: unknown) {
    setError("");
    setBusy(true);
    const serial = JSON.stringify({ action, payload });
    if (retry.current?.serial !== serial)
      retry.current = { serial, key: crypto.randomUUID() };
    try {
      await request({ action, payload, key: retry.current.key });
      await cache.invalidateQueries({ queryKey: ["workspace"] });
      retry.current = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ws-panel ws-content-studio">
      <div className="ws-panel-title">
        <h2>Stay with the conversation</h2>
        <Headphones size={22} />
      </div>
      {(error || q.error) && (
        <p className="ws-form-error" role="alert">
          {error || q.error?.message}
        </p>
      )}
      {preview ? (
        <p>
          Customer support threads appear here after the database is connected.
          Real-time visitor conversations remain in the separate live agent
          inbox.
        </p>
      ) : (
        <div className="ws-support-layout">
          <div className="ws-support-list">
            {cases.map((c) => (
              <button
                key={c.id}
                className={current?.id === c.id ? "selected" : ""}
                onClick={() => setSelected(c.id)}
              >
                <strong>{c.name}</strong>
                <span>{c.subject}</span>
                <small>
                  {c.status} · {c.priority}
                </small>
              </button>
            ))}
          </div>
          {current ? (
            <div className="ws-support-thread">
              <div className="ws-panel-title">
                <h3>{current.subject}</h3>
                <button
                  className="ws-button"
                  disabled={busy}
                  onClick={() =>
                    void send(
                      current.status === "open" ? "resolve" : "reopen",
                      { id: current.id },
                    )
                  }
                >
                  {current.status === "open" ? "Resolve case" : "Reopen case"}
                </button>
              </div>
              <p>
                {current.name} · {current.priority}
              </p>
              <div className="ws-thread-messages">
                {current.messages.map((m) => (
                  <article key={m.id}>
                    <small>
                      {m.actor} · {new Date(m.created_at).toLocaleString()}
                    </small>
                    <p>{m.body}</p>
                  </article>
                ))}
              </div>
              {current.status === "open" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void send("reply", { id: current.id, body: f.get("body") });
                  }}
                >
                  <label>
                    Reply to customer
                    <textarea name="body" required maxLength={2000} rows={3} />
                  </label>
                  <button disabled={busy} className="ws-button primary">
                    <Send size={15} />
                    Send reply
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="ws-content-empty">
              <h3>No assigned support cases.</h3>
              <p>New cases retain a named owner and a conversation history.</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
