"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AccessibleDialog from "../components/accessible-dialog";
import { parseMinor } from "../../../../packages/domain/src/commands";
import type { CataloguePackage } from "../public-content";
import { ArrowUpRight, Mountain, Plus, X } from "lucide-react";
async function api(body?: unknown) {
  const r = await fetch("/api/catalogue", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Catalogue request failed");
  return d;
}
export default function Catalogue({ preview }: { preview: boolean }) {
  const q = useQuery({
      queryKey: ["workspace", "catalogue"],
      queryFn: () => api(),
      enabled: !preview,
    }),
    cache = useQueryClient();
  const [edit, setEdit] = useState<CataloguePackage | null>(null),
    [show, setShow] = useState<CataloguePackage | null>(null),
    [creating, setCreating] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const packages: CataloguePackage[] = q.data?.packages || [];
  async function send(action: string, payload: unknown) {
    setBusy(true);
    setError("");
    try {
      await api({ action, payload });
      await cache.invalidateQueries({ queryKey: ["workspace"] });
      setEdit(null);
      setShow(null);
      setCreating(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <div className="ws-panel-title">
        <h2>One catalogue. Every departure.</h2>
        <button
          className="ws-button"
          disabled={preview}
          onClick={() => setCreating(true)}
        >
          <Plus size={16} />
          New package
        </button>
      </div>
      <p>
        Published packages appear on the public website. Each dated departure
        references the same package record. Editing a published journey requires
        returning it to draft.
      </p>
      {(error || q.error) && (
        <p className="ws-form-error" role="alert">
          {error || q.error?.message}
        </p>
      )}
      <div className="ws-content-grid">
        {packages.map((p) => (
          <article key={p.id}>
            <Mountain size={22} />
            <span className="ws-status">{p.state}</span>
            <h3>{p.title}</h3>
            <p>
              {p.region} · {p.duration_days} days · v{p.revision}
            </p>
            <div className="ws-content-actions">
              <button
                onClick={() => {
                  setError("");
                  setShow(p);
                }}
              >
                Preview <ArrowUpRight size={13} />
              </button>
              {["draft", "review"].includes(p.state) && (
                <button
                  onClick={() => {
                    setError("");
                    setEdit(p);
                  }}
                >
                  Edit
                </button>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  void send("transition", {
                    id: p.id,
                    revision: p.revision,
                    state: p.state === "draft" ? "review" : "draft",
                    previewed: false,
                  })
                }
              >
                {p.state === "draft" ? "Send for review" : "Return to draft"}
              </button>
            </div>
          </article>
        ))}
        {!packages.length && (
          <div className="ws-content-empty">
            <Mountain size={32} />
            <h3>Make space for the next adventure.</h3>
            <p>
              {preview
                ? "Connect your workspace to manage the shared tour catalogue."
                : "Create a draft package, add its details and send it for publication review."}
            </p>
          </div>
        )}
      </div>
      {creating && (
        <AccessibleDialog
          title="Create package"
          className="ws-dialog ws-record-dialog"
          overlayClass="ws-dialog-overlay"
          onClose={() => {
            if (!busy) setCreating(false);
          }}
        >
          <button
            aria-label="Close"
            className="ws-dialog-close"
            onClick={() => setCreating(false)}
          >
            <X />
          </button>
          <h2>A new chapter</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void send("create", {
                slug: f.get("slug"),
                title: f.get("title"),
              });
            }}
          >
            <label>
              Journey title
              <input name="title" required maxLength={200} />
            </label>
            <label>
              Unique URL slug
              <input
                name="slug"
                required
                pattern="[a-z0-9-]+"
                maxLength={100}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="ws-button primary" disabled={busy}>
              Create draft
            </button>
          </form>
        </AccessibleDialog>
      )}
      {edit && (
        <AccessibleDialog
          title="Edit package"
          className="ws-dialog ws-record-dialog"
          overlayClass="ws-dialog-overlay"
          onClose={() => {
            if (!busy) setEdit(null);
          }}
        >
          <button
            aria-label="Close"
            className="ws-dialog-close"
            onClick={() => setEdit(null)}
          >
            <X />
          </button>
          <h2>{edit.title}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                const price = String(f.get("price"));
                void send("edit", {
                  id: edit.id,
                  revision: edit.revision,
                  title: f.get("title"),
                  region: f.get("region"),
                  tag: f.get("tag"),
                  duration_days: Number(f.get("days")),
                  price_minor: price === "0" ? 0 : parseMinor(price),
                  currency: f.get("currency"),
                  group_style: f.get("group"),
                  description: f.get("description"),
                  image_url: f.get("image"),
                });
              } catch (e) {
                setError(e instanceof Error ? e.message : "Check price");
              }
            }}
          >
            <div className="ws-form-grid">
              <label className="wide">
                Title
                <input
                  name="title"
                  required
                  maxLength={200}
                  defaultValue={edit.title}
                />
              </label>
              <label>
                Region
                <select name="region" defaultValue={edit.region}>
                  {[
                    "India",
                    "North India",
                    "South India",
                    "North East India",
                    "International",
                  ].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label>
                Journey label
                <input
                  name="tag"
                  required
                  maxLength={100}
                  defaultValue={edit.tag}
                />
              </label>
              <label>
                Duration (days)
                <input
                  name="days"
                  type="number"
                  required
                  min={1}
                  max={365}
                  defaultValue={edit.duration_days}
                />
              </label>
              <label>
                Starting price per person
                <input
                  name="price"
                  required
                  inputMode="decimal"
                  defaultValue={Number(edit.price_minor) / 100}
                />
              </label>
              <label>
                Currency
                <select name="currency" defaultValue={edit.currency}>
                  {["INR", "USD", "EUR", "AED"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Group style
                <input
                  name="group"
                  required
                  maxLength={100}
                  defaultValue={edit.group_style}
                />
              </label>
              <label className="wide">
                Description & planning information
                <textarea
                  name="description"
                  rows={7}
                  required
                  maxLength={8000}
                  defaultValue={edit.description}
                />
              </label>
              <label className="wide">
                Image URL (images.unsplash.com, or blank)
                <input
                  name="image"
                  type="url"
                  maxLength={500}
                  defaultValue={edit.image_url}
                />
              </label>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="ws-button primary" disabled={busy}>
              Save draft
            </button>
          </form>
        </AccessibleDialog>
      )}
      {show && (
        <AccessibleDialog
          title="Package preview"
          className="ws-dialog ws-record-dialog"
          overlayClass="ws-dialog-overlay"
          onClose={() => {
            if (!busy) setShow(null);
          }}
        >
          <button
            aria-label="Close"
            className="ws-dialog-close"
            onClick={() => setShow(null)}
          >
            <X />
          </button>
          <span className="ws-eyebrow">
            PRIVATE PACKAGE PREVIEW / {show.state}
          </span>
          <h2>{show.title}</h2>
          {show.image_url && (
            <img
              src={show.image_url}
              alt=""
              className="ws-package-preview-image"
            />
          )}
          <p>
            {show.region} · {show.duration_days} days · {show.group_style}
          </p>
          <p>
            {new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency: show.currency,
            }).format(Number(show.price_minor) / 100)}{" "}
            per person, starting estimate
          </p>
          {show.description.split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {show.state === "review" && (
            <button
              disabled={busy}
              className="ws-button primary"
              onClick={() =>
                void send("transition", {
                  id: show.id,
                  revision: show.revision,
                  state: "published",
                  previewed: true,
                })
              }
            >
              Approve & publish
            </button>
          )}
          {show.state === "published" && (
            <>
              <a
                href={`/journeys/${show.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                Open public journey ↗
              </a>
              <button
                className="ws-button"
                disabled={busy}
                onClick={() =>
                  void send("transition", {
                    id: show.id,
                    revision: show.revision,
                    state: "archived",
                    previewed: false,
                  })
                }
              >
                Archive package
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </AccessibleDialog>
      )}
    </section>
  );
}
