"use client";
import Catalogue from "./catalogue";
import AccessibleDialog from "../components/accessible-dialog";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, FileText, Plus, Star, X } from "lucide-react";
type Item = {
  id: string;
  kind: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  destination: string;
  state: string;
  revision: number;
};
type Review = {
  id: string;
  display_name: string;
  rating: number;
  body: string;
  state: string;
};
async function call(body?: unknown) {
  const r = await fetch("/api/content", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Content request failed");
  return d;
}
export default function ContentStudio({
  preview,
  reviews = false,
}: {
  preview: boolean;
  reviews?: boolean;
}) {
  const [catalogue, setCatalogue] = useState(false);
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["workspace", "content"],
    queryFn: () => call(),
    enabled: !preview,
  });
  const [edit, setEdit] = useState<Item | null | "new">(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState<Item | null>(null);
  async function mutate(action: string, payload: unknown) {
    setBusy(true);
    setError("");
    try {
      await call({ action, payload });
      await cache.invalidateQueries({ queryKey: ["workspace"] });
      setEdit(null);
      setShow(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  const history: {
    content_id: string;
    revision: number;
    title: string;
    state: string;
    created_at: string;
  }[] = query.data?.history || [];
  const items: Item[] = query.data?.items || [];
  const ratings: Review[] = query.data?.reviews || [];
  if (catalogue && !reviews)
    return (
      <section className="ws-panel ws-content-studio">
        <div className="ws-delivery-tabs">
          <button onClick={() => setCatalogue(false)}>Stories & banners</button>
          <button className="active">Journey catalogue</button>
        </div>
        <Catalogue preview={preview} />
      </section>
    );
  return (
    <section className="ws-panel ws-content-studio">
      {!reviews && (
        <div className="ws-delivery-tabs">
          <button className="active">Stories & banners</button>
          <button onClick={() => setCatalogue(true)}>Journey catalogue</button>
        </div>
      )}
      <div className="ws-panel-title">
        <h2>
          {reviews ? "Customer voices" : "Stories, announcements & campaigns"}
        </h2>
        {!reviews && (
          <button
            className="ws-button"
            disabled={preview}
            onClick={() => setEdit("new")}
          >
            <Plus size={16} />
            Create draft
          </button>
        )}
      </div>
      {preview && (
        <p className="ws-form-note">
          Connect the workspace to create, review and publish shared content. No
          sample testimonials are presented as real customer reviews.
        </p>
      )}
      {(error || query.error) && (
        <p role="alert" className="ws-form-error">
          {error || query.error?.message}
        </p>
      )}
      {query.isPending && !preview ? (
        <p>Loading content…</p>
      ) : reviews ? (
        <div className="ws-content-grid">
          {ratings.length ? (
            ratings.map((r) => (
              <article key={r.id}>
                <Star />
                <span className="ws-status">{r.state}</span>
                <h3>
                  {r.display_name} · {r.rating}/5
                </h3>
                <p>{r.body}</p>
                {r.state === "pending" && (
                  <div className="ws-content-actions">
                    <button
                      disabled={busy}
                      onClick={() =>
                        void mutate("review.moderate", {
                          id: r.id,
                          state: "published",
                        })
                      }
                    >
                      Approve
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        void mutate("review.moderate", {
                          id: r.id,
                          state: "rejected",
                        })
                      }
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))
          ) : (
            <div className="ws-content-empty">
              <Star size={32} />
              <h3>Real experiences. Honest feedback.</h3>
              <p>
                Reviews linked to a booking or event appear here for moderation.
                There are no approved reviews yet.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="ws-content-grid">
          {items.length ? (
            items.map((c) => (
              <article key={c.id}>
                <div className="ws-content-meta">
                  <FileText size={19} />
                  <span>
                    {c.kind} / v{c.revision}
                  </span>
                  <span className="ws-status">{c.state}</span>
                </div>
                <h3>{c.title}</h3>
                <p>{c.summary}</p>
                <div className="ws-content-actions">
                  <button onClick={() => setShow(c)}>
                    Preview <ArrowUpRight size={13} />
                  </button>
                  {["draft", "review"].includes(c.state) && (
                    <button onClick={() => setEdit(c)}>Edit draft</button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() =>
                      void mutate("transition", {
                        id: c.id,
                        revision: c.revision,
                        state:
                          c.state === "draft"
                            ? "review"
                            : c.state === "review"
                              ? "draft"
                              : "draft",
                        previewed: false,
                        starts_at: "",
                        expires_at: "",
                      })
                    }
                  >
                    {c.state === "draft"
                      ? "Send for review"
                      : "Return to draft"}
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="ws-content-empty">
              <FileText size={32} />
              <h3>A thoughtful story starts here.</h3>
              <p>
                Create a journal article or homepage announcement. Drafts stay
                private until a publisher approves them.
              </p>
            </div>
          )}
        </div>
      )}
      {edit && (
        <AccessibleDialog
          title="Content editor"
          overlayClass="ws-dialog-overlay"
          className="ws-dialog ws-record-dialog"
          onClose={() => {
            if (!busy) setEdit(null);
          }}
        >
          <button
            className="ws-dialog-close"
            onClick={() => setEdit(null)}
            aria-label="Close editor"
          >
            <X />
          </button>
          <h2>{edit === "new" ? "Create a story" : "Edit draft"}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const payload = {
                title: String(f.get("title")),
                summary: String(f.get("summary")),
                body: String(f.get("body")),
                destination: String(f.get("destination")),
              };
              void mutate(
                edit === "new" ? "create" : "edit",
                edit === "new"
                  ? { ...payload, kind: f.get("kind"), slug: f.get("slug") }
                  : { ...payload, id: edit.id, revision: edit.revision },
              );
            }}
          >
            <div className="ws-form-grid">
              {edit === "new" && (
                <>
                  <label>
                    Type
                    <select name="kind">
                      <option value="story">Journal story</option>
                      <option value="banner">Homepage banner</option>
                    </select>
                  </label>
                  <label>
                    Unique URL slug
                    <input
                      required
                      name="slug"
                      pattern="[a-z0-9-]+"
                      maxLength={100}
                      placeholder="a-slower-way-to-travel"
                    />
                  </label>
                </>
              )}
              <label className="wide">
                Title
                <input
                  required
                  name="title"
                  maxLength={200}
                  defaultValue={edit === "new" ? "" : edit.title}
                />
              </label>
              <label className="wide">
                Short introduction
                <textarea
                  name="summary"
                  maxLength={600}
                  defaultValue={edit === "new" ? "" : edit.summary}
                />
              </label>
              <label className="wide">
                Story text (paragraphs separated by a blank line)
                <textarea
                  name="body"
                  rows={8}
                  maxLength={8000}
                  defaultValue={edit === "new" ? "" : edit.body}
                />
              </label>
              <label className="wide">
                Internal destination
                <input
                  name="destination"
                  required
                  defaultValue={
                    edit === "new" ? "/#journeys" : edit.destination
                  }
                />
              </label>
            </div>
            <p className="ws-form-note">
              Saving an edit returns content to draft. A publisher must approve
              it again.
            </p>
            <button className="ws-button primary" disabled={busy}>
              Save draft
            </button>
            {error && <p role="alert">{error}</p>}
          </form>
        </AccessibleDialog>
      )}
      {show && (
        <AccessibleDialog
          title="Content preview"
          overlayClass="ws-dialog-overlay"
          className="ws-dialog ws-record-dialog"
          onClose={() => {
            if (!busy) setShow(null);
          }}
        >
          <button
            aria-label="Close preview"
            className="ws-dialog-close"
            onClick={() => setShow(null)}
          >
            <X />
          </button>
          <span className="ws-eyebrow">PRIVATE PREVIEW / {show.state}</span>
          <h2>{show.title}</h2>
          <p>{show.summary}</p>
          {show.body.split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <a href={show.destination} target="_blank" rel="noreferrer">
            Check destination ↗
          </a>
          {show.state === "review" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void mutate("transition", {
                  id: show.id,
                  revision: show.revision,
                  state: "published",
                  previewed: true,
                  starts_at: f.get("starts")
                    ? new Date(String(f.get("starts"))).toISOString()
                    : "",
                  expires_at: f.get("expires")
                    ? new Date(String(f.get("expires"))).toISOString()
                    : "",
                });
              }}
            >
              <div className="ws-form-grid">
                <label>
                  Start (local time, optional)
                  <input name="starts" type="datetime-local" />
                </label>
                <label>
                  Expiry (local time, optional)
                  <input name="expires" type="datetime-local" />
                </label>
              </div>
              <p>
                Publishing requires the publisher role. The default announcement
                returns on expiry.
              </p>
              <button className="ws-button primary" disabled={busy}>
                Approve & publish
              </button>
            </form>
          )}
          {show.state === "published" && (
            <button
              className="ws-button"
              disabled={busy}
              onClick={() =>
                void mutate("transition", {
                  id: show.id,
                  revision: show.revision,
                  state: "archived",
                  previewed: false,
                  starts_at: "",
                  expires_at: "",
                })
              }
            >
              Archive publication
            </button>
          )}
          <details className="ws-revision-history">
            <summary>Revision history & restore</summary>
            <p>
              Restoring creates a new draft revision. A publisher must approve
              it before it becomes public.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void mutate("restore", {
                  id: show.id,
                  revision: show.revision,
                  restore_revision: Number(
                    new FormData(e.currentTarget).get("revision"),
                  ),
                });
              }}
            >
              <label>
                Saved revision
                <select name="revision" required>
                  {history
                    .filter(
                      (h) =>
                        h.content_id === show.id &&
                        h.revision !== show.revision,
                    )
                    .map((h) => (
                      <option key={h.revision} value={h.revision}>
                        v{h.revision} · {h.state} · {h.title}
                      </option>
                    ))}
                </select>
              </label>
              <button
                disabled={
                  busy ||
                  !history.some(
                    (h) =>
                      h.content_id === show.id && h.revision !== show.revision,
                  )
                }
                className="ws-button"
              >
                Restore as new draft
              </button>
            </form>
          </details>
          {error && <p role="alert">{error}</p>}
        </AccessibleDialog>
      )}
    </section>
  );
}
