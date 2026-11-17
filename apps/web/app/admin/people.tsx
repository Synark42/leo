"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, UserRound } from "lucide-react";
type Profile = { id: string; display_name: string; role: string };
type Contact = { id: string; name: string; email: string };
type Link = { profile_id: string; contact_id: string };
async function request(body?: unknown) {
  const r = await fetch("/api/people", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Access request failed");
  return d;
}
export default function People({ preview }: { preview: boolean }) {
  const q = useQuery({
      queryKey: ["workspace", "people"],
      queryFn: () => request(),
      enabled: !preview,
    }),
    cache = useQueryClient();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const profiles: Profile[] = q.data?.profiles || [],
    contacts: Contact[] = q.data?.contacts || [],
    links: Link[] = q.data?.links || [];
  async function change(action: string, payload: unknown) {
    setBusy(true);
    setError("");
    try {
      await request({ action, payload });
      await cache.invalidateQueries({ queryKey: ["workspace", "people"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save access");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ws-panel ws-content-studio">
      <div className="ws-panel-title">
        <h2>Named people. Explicit access.</h2>
        <ShieldCheck size={22} />
      </div>
      <p>
        Staff accounts and MFA are provisioned in Supabase by an authorised
        administrator. Owner-only customer links grant access to that contact’s
        bookings, events and support. Verify identity before linking; matching
        an email is not enough.
      </p>
      {preview && (
        <p className="ws-form-note">
          Connect the workspace to view real profiles and manage customer links.
        </p>
      )}
      {(error || q.error) && (
        <p role="alert" className="ws-form-error">
          {error || q.error?.message}
        </p>
      )}
      <div className="ws-content-grid">
        {profiles.map((p) => (
          <article key={p.id}>
            <UserRound size={22} />
            <h3>{p.display_name}</h3>
            <span className="ws-status">{p.role}</span>
            <p className="ws-form-note">{p.id}</p>
            {links
              .filter((l) => l.profile_id === p.id)
              .map((l) => (
                <div className="ws-content-actions" key={l.contact_id}>
                  <span>
                    {contacts.find((c) => c.id === l.contact_id)?.name ||
                      l.contact_id}
                  </span>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void change("unlink", {
                        profile_id: l.profile_id,
                        contact_id: l.contact_id,
                      })
                    }
                  >
                    Revoke link
                  </button>
                </div>
              ))}
          </article>
        ))}
      </div>
      {!preview && (
        <form
          className="ws-access-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void change("link", {
              profile_id: f.get("profile"),
              contact_id: f.get("contact"),
            });
          }}
        >
          <h3>Link a verified customer account</h3>
          <div className="ws-form-grid">
            <label>
              Customer profile
              <select name="profile" required defaultValue="">
                <option value="" disabled>
                  Choose customer
                </option>
                {profiles
                  .filter((p) => p.role === "customer")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name} · {p.id.slice(0, 8)}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Business contact
              <select name="contact" required defaultValue="">
                <option value="" disabled>
                  Choose contact
                </option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.email}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <input type="checkbox" required /> I verified that this account
            belongs to this customer.
          </label>
          <button className="ws-button primary" disabled={busy}>
            Grant customer access
          </button>
        </form>
      )}
    </section>
  );
}
