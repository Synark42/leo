"use client";
import ContentStudio from "./content-studio";
import People from "./people";
import Delivery from "./delivery";
import Reports from "./reports";
import SupportInbox from "./support-inbox";
import { useEffect, useMemo, useRef, useState } from "react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { ThemeProvider, useTheme } from "next-themes";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueries,
  useQueryClient,
} from "@tanstack/react-query";
import { tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm } from "react-hook-form";
import {
  Compass,
  LayoutDashboard,
  MessageSquare,
  FileText,
  Mountain,
  CalendarDays,
  Wallet,
  Headphones,
  History,
  BookOpen,
  Star,
  Users,
  Settings,
  Search,
  Plus,
  ArrowUpRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck,
  Database,
  CheckCircle2,
  LogOut,
  RefreshCw,
  LockKeyhole,
} from "lucide-react";
import { languageNames, locales, messages, type Locale } from "./messages";
import { previewRows } from "./fixtures";
import {
  parseMinor,
  commandSchema,
} from "../../../../packages/domain/src/commands";
import "./workspace.css";
type Row = Record<string, unknown>;
type User = { id: string; display_name: string; role: string };
const features = tableFeatures({});
const EMPTY: Row[] = [];
const nav = [
  ["overview", LayoutDashboard],
  ["enquiries", MessageSquare],
  ["quotes", FileText],
  ["departures", Mountain],
  ["bookings", BookOpen],
  ["events", CalendarDays],
  ["receipts", Wallet],
  ["delivery", Compass],
  ["reports", LayoutDashboard],
  ["support", Headphones],
  ["audit", History],
  ["content", FileText],
  ["reviews", Star],
  ["people", Users],
  ["settings", Settings],
] as const;
const fields: Record<string, string[]> = {
  enquiries: ["name", "interest", "status", "next_action", "locale"],
  quotes: [
    "name",
    "kind",
    "version",
    "total_minor",
    "people",
    "expires_at",
    "accepted_version_id",
  ],
  departures: [
    "title",
    "starts_at",
    "capacity",
    "confirmed_seats",
    "held_seats",
    "verified_supply",
  ],
  bookings: [
    "name",
    "title",
    "seats",
    "status",
    "value_minor",
    "collected_minor",
    "balance_minor",
  ],
  events: [
    "title",
    "name",
    "guests",
    "status",
    "value_minor",
    "collected_minor",
    "balance_minor",
  ],
  receipts: ["reference", "name", "amount_minor", "received_at"],
  support: ["name", "subject", "priority", "status"],
  audit: ["actor", "action", "record_id", "created_at"],
};
async function request(path: string, body?: unknown) {
  const r = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Workspace request failed.");
  return data;
}
function human(s: string) {
  return s.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
function value(row: Row, key: string, locale: string) {
  const v = row[key];
  if (key === "accepted_version_id")
    return v ? "Accepted" : "Awaiting acceptance";
  if (v === null || v === undefined) return "—";
  if (key.endsWith("_minor"))
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: String(row.currency || "INR"),
    }).format(Number(v) / 100);
  if (key.endsWith("_at"))
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
      new Date(String(v)),
    );
  if (typeof v === "boolean") return v ? "Verified" : "Unconfirmed";
  return String(v);
}
export default function Admin() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: 15000,
            refetchOnWindowFocus: true,
          },
        },
      }),
  );
  const [locale, setLocale] = useState<Locale>("en");
  useEffect(() => {
    try {
      const l = localStorage.getItem("leo-workspace-locale");
      if (locales.includes(l as Locale)) setLocale(l as Locale);
    } catch {}
  }, []);
  function language(l: Locale) {
    setLocale(l);
    try {
      localStorage.setItem("leo-workspace-locale", l);
    } catch {}
  }
  return (
    <ThemeProvider
      attribute="data-admin-theme"
      defaultTheme="system"
      enableSystem
      storageKey="leo-admin-theme"
    >
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Kolkata"
        messages={messages[locale]}
      >
        <QueryClientProvider client={client}>
          <Workspace locale={locale} setLocale={language} />
        </QueryClientProvider>
      </NextIntlClientProvider>
    </ThemeProvider>
  );
}
function Workspace({
  locale,
  setLocale,
}: {
  locale: Locale;
  setLocale: (l: Locale) => void;
}) {
  const t = useTranslations(),
    { theme, setTheme } = useTheme(),
    cache = useQueryClient();
  const [module, setModule] = useState("overview"),
    [user, setUser] = useState<User | null>(null),
    [mode, setMode] = useState<"preview" | "connected">("preview"),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(0),
    [login, setLogin] = useState(false),
    [factor, setFactor] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [command, setCommand] = useState<string | null>(null),
    [notice, setNotice] = useState("");
  const { register, handleSubmit, reset } = useForm<{
    email: string;
    password: string;
    code: string;
  }>();
  useEffect(() => {
    let alive = true;
    if (new URLSearchParams(window.location.search).get("login") === "1")
      setLogin(true);
    request("/api/live-chat/auth")
      .then((d) => {
        if (alive) {
          setUser(d.agent);
          setMode("connected");
          setLogin(false);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const capabilityQuery = useQuery({
    queryKey: ["workspace", user?.id, "capabilities"],
    queryFn: () => request("/api/admin?module=capabilities"),
    enabled: mode === "connected",
  });
  const allowedModules: string[] = capabilityQuery.data?.data?.modules || [
    "overview",
    "settings",
  ];
  const allowedCommands: string[] = capabilityQuery.data?.data?.commands || [];
  useEffect(() => {
    if (
      mode === "connected" &&
      capabilityQuery.data &&
      !capabilityQuery.data.data.modules.includes(module)
    )
      setModule(capabilityQuery.data.data.modules[0] || "settings");
  }, [mode, capabilityQuery.data, module]);
  const query = useQuery({
    queryKey: ["workspace", user?.id, module, search, page],
    queryFn: () =>
      request(
        `/api/admin?module=${module}&search=${encodeURIComponent(search)}&page=${page}&size=25`,
      ),
    enabled:
      mode === "connected" &&
      allowedModules.includes(module) &&
      ![
        "content",
        "reviews",
        "people",
        "settings",
        "delivery",
        "reports",
      ].includes(module),
  });
  const rows: Row[] = useMemo(
    () =>
      mode === "preview"
        ? (previewRows[module] || []).filter((r) =>
            Object.values(r)
              .join(" ")
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
        : query.error
          ? EMPTY
          : query.data?.data?.rows || EMPTY,
    [mode, module, search, query.error, query.data],
  );
  const summary =
    mode === "preview"
      ? { open_enquiries: 2, departures: 1, active_projects: 1, open_cases: 1 }
      : query.data?.data || {};
  const columns = useMemo<ColumnDef<typeof features, Row>[]>(
    () => [
      ...(fields[module] || []).map((key) => ({
        accessorKey: key,
        header: human(key),
        cell: ({ row }: { row: { original: Row } }) =>
          ["status", "priority", "verified_supply", "locale"].includes(key) ? (
            <span className={`ws-status status-${row.original[key]}`}>
              {value(row.original, key, locale)}
            </span>
          ) : (
            <span title={value(row.original, key, locale)}>
              {value(row.original, key, locale)}
            </span>
          ),
      })),
      ...(module === "quotes"
        ? [
            {
              id: "action",
              header: "Action",
              cell: ({ row }: { row: { original: Row } }) => (
                <div className="ws-content-actions">
                  <button
                    className="ws-inline-action"
                    disabled={
                      mode === "preview" || !!row.original.accepted_version_id
                    }
                    onClick={() => {
                      setCommand(
                        `accept:${row.original.id}:${row.original.version_id}`,
                      );
                      setError("");
                    }}
                  >
                    Record acceptance <ArrowUpRight size={13} />
                  </button>
                  <button
                    className="ws-inline-action"
                    disabled={
                      mode === "preview" || !!row.original.accepted_version_id
                    }
                    onClick={() => setCommand(`revise:${row.original.id}`)}
                  >
                    Revise quote
                  </button>
                </div>
              ),
            },
          ]
        : []),
      ...(module === "bookings"
        ? [
            {
              id: "capacity-action",
              header: "Action",
              cell: ({ row }: { row: { original: Row } }) => (
                <button
                  className="ws-inline-action"
                  disabled={mode === "preview" || row.original.status === "cancelled"}
                  onClick={() => {
                    setCommand(`cancel-booking:${row.original.id}`);
                    setError("");
                  }}
                >
                  {row.original.status === "cancelled" ? "Cancelled" : "Cancel booking"}
                </button>
              ),
            },
          ]
        : []),
      ...(module === "enquiries"
        ? [
            {
              id: "followup",
              header: "Follow up",
              cell: ({ row }: { row: { original: Row } }) => (
                <button
                  className="ws-inline-action"
                  disabled={
                    mode === "preview" ||
                    ["won", "closed"].includes(String(row.original.status))
                  }
                  onClick={() => setCommand(`followup:${row.original.id}`)}
                >
                  Update next action ↗
                </button>
              ),
            },
          ]
        : []),
    ],
    [module, locale, mode],
  );
  const table = useTable({ features, data: rows, columns });
  function navigate(next: string) {
    setModule(next);
    setSearch("");
    setPage(0);
    setError("");
    setNotice("");
  }
  async function signIn(form: {
    email: string;
    password: string;
    code: string;
  }) {
    setBusy(true);
    setError("");
    try {
      const d = await request(
        "/api/live-chat/auth",
        factor
          ? { action: "verify", factorId: factor, code: form.code }
          : { email: form.email, password: form.password },
      );
      if (d.mfaRequired) {
        setFactor(d.factorId);
        reset({ email: form.email, password: "", code: "" });
      } else {
        setUser(d.agent);
        setMode("connected");
        setLogin(false);
        setFactor(null);
        reset();
        cache.clear();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    setBusy(true);
    try {
      const r = await fetch("/api/live-chat/auth", { method: "DELETE" });
      if (!r.ok) throw new Error("Sign out failed.");
      cache.clear();
      setUser(null);
      setMode("preview");
      navigate("overview");
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  const createAction: Record<string, string> = {
    enquiries: "enquiry.create",
    quotes: "quote.create",
    departures: "departure.create",
    receipts: "receipt.record",
    support: "case.create",
  };
  return (
    <div
      className="admin-app"
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
    >
      <a href="#workspace-content" className="ws-skip">
        Skip to workspace content
      </a>
      <aside className="ws-sidebar">
        <a href="/" className="ws-brand">
          <span>
            L<small>✦</small>
          </span>
          <strong>
            leo<small>WORKSPACE</small>
          </strong>
        </a>
        <div className="ws-organisation">
          <span>LE</span>
          <div>
            <strong>Leo Events & Tours</strong>
            <small>One team. Extraordinary work.</small>
          </div>
          <ShieldCheck size={16} />
        </div>
        <span className="ws-nav-label">YOUR WORKSPACE</span>
        <nav aria-label="Workspace modules">
          {nav
            .filter(
              ([key]) => mode === "preview" || allowedModules.includes(key),
            )
            .map(([key, Icon], i) => (
              <button
                key={key}
                aria-current={module === key ? "page" : undefined}
                aria-label={t(key)}
                title={t(key)}
                onClick={() => navigate(key)}
                className={module === key ? "current" : ""}
              >
                <Icon size={17} />
                <span>{t(key)}</span>
                {key === "enquiries" && mode === "preview" && <i>2</i>}
                {i === 8 && <span />}
              </button>
            ))}
        </nav>
        <a href="/agent" className="ws-inbox-link">
          <Headphones size={18} />
          <span>
            Live agent inbox<small>Be the person behind the plan</small>
          </span>
          <ArrowUpRight size={15} />
        </a>
        <div className="ws-profile">
          <span>{user?.display_name?.slice(0, 2).toUpperCase() || "LP"}</span>
          <div>
            <strong>{user?.display_name || "Workspace preview"}</strong>
            <small>{user?.role || "Synthetic data · read only"}</small>
          </div>
          {user ? (
            <button
              aria-label={t("signOut")}
              onClick={() => void signOut()}
              disabled={busy}
            >
              <LogOut size={16} />
            </button>
          ) : (
            <button aria-label="Sign in" onClick={() => setLogin(true)}>
              <LockKeyhole size={16} />
            </button>
          )}
        </div>
      </aside>
      <div className="ws-main">
        <header className="ws-top">
          <span>
            {t("workspace")} <ChevronRight size={12} /> {t(module)}
          </span>
          <div>
            <select
              aria-label="Workspace language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
            >
              {locales.map((l) => (
                <option key={l} value={l}>
                  {languageNames[l]}
                </option>
              ))}
            </select>
            <select
              aria-label="Colour theme"
              value={theme || "system"}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="system">{t("system")}</option>
              <option value="light">{t("light")}</option>
              <option value="dark">{t("dark")}</option>
            </select>
            <span className={`ws-mode ${mode}`}>
              {mode === "preview" ? "DESIGN PREVIEW" : "CONNECTED"}
            </span>
          </div>
        </header>
        <main id="workspace-content">
          <div className="ws-page-heading">
            <div>
              <div className="ws-eyebrow">LEO / OPERATIONS & EXPERIENCES</div>
              <h1>{module === "overview" ? t("attention") : t(module)}</h1>
              <p>
                {module === "overview"
                  ? "Bring the people, plans and little details together."
                  : "Thoughtfully organised. Connected to the same business records."}
              </p>
            </div>
            {mode === "preview" ? (
              <button
                className="ws-button primary"
                onClick={() => setLogin(true)}
              >
                Connect workspace <ArrowUpRight size={16} />
              </button>
            ) : (
              createAction[module] &&
              allowedCommands.includes(createAction[module]) && (
                <button
                  className="ws-button primary"
                  onClick={() => setCommand(createAction[module])}
                >
                  <Plus size={16} />
                  {t("newRecord")}
                </button>
              )
            )}
          </div>
          {mode === "preview" && (
            <div className="ws-preview-banner">
              <Database size={18} />
              <span>
                <strong>A working design, ready for your records.</strong>{" "}
                Preview data is synthetic and read only. Sign in after
                connecting Supabase to use durable workflows.
              </span>
              <button onClick={() => navigate("settings")}>
                View setup <ArrowRight size={15} />
              </button>
            </div>
          )}
          {(error || query.error || capabilityQuery.error) && (
            <div className="ws-error" role="alert">
              {error || query.error?.message || capabilityQuery.error?.message}
              <button onClick={() => void query.refetch()}>Retry</button>
            </div>
          )}
          {notice && (
            <div className="ws-success" role="status">
              <CheckCircle2 size={17} />
              {notice}
            </div>
          )}
          {query.isLoading && mode === "connected" ? (
            <div className="ws-loading">{t("loading")}</div>
          ) : module === "overview" ? (
            <>
              <div className="ws-stats">
                {[
                  ["open_enquiries", "Enquiries to follow up", MessageSquare],
                  ["departures", "Open departures", Mountain],
                  ["active_projects", "Active event projects", CalendarDays],
                  ["open_cases", "Support cases", Headphones],
                ].map(([key, label, Icon]) => (
                  <div className="ws-stat" key={String(key)}>
                    <div>
                      <span>{String(label)}</span>
                      <Icon size={18} />
                    </div>
                    <strong>{String(summary[String(key)] ?? "—")}</strong>
                    <small>
                      {mode === "preview"
                        ? "Synthetic pilot record"
                        : "Within your permitted scope"}
                    </small>
                  </div>
                ))}
              </div>
              <div className="ws-overview-grid">
                <section className="ws-panel ws-next">
                  <div className="ws-panel-title">
                    <h2>The next thoughtful step</h2>
                    <span>FOCUS / TODAY</span>
                  </div>
                  <div className="ws-focus-icon">
                    <Compass size={38} />
                  </div>
                  <h3>
                    Every great experience
                    <br />
                    starts with a conversation.
                  </h3>
                  <p>
                    Give every enquiry an owner, a next action, and a clear path
                    from first hello to the journey home.
                  </p>
                  <button
                    className="ws-button"
                    onClick={() => navigate("enquiries")}
                  >
                    Open enquiry workspace <ArrowRight size={16} />
                  </button>
                  <div className="ws-route">
                    <span />
                    <i />
                    <span />
                    <i />
                    <span />
                  </div>
                  <div className="ws-route-labels">
                    <span>Enquiry</span>
                    <span>Plan</span>
                    <span>Experience</span>
                  </div>
                </section>
                <section className="ws-panel">
                  <div className="ws-panel-title">
                    <h2>Keep everything moving</h2>
                    <span>YOUR SHORTCUTS</span>
                  </div>
                  {[
                    [
                      "quotes",
                      "Prepare the next version",
                      "Immutable quotes with expiry and acceptance evidence",
                    ],
                    [
                      "departures",
                      "Make room for the next journey",
                      "Verified supply, seat capacity and dated departures",
                    ],
                    [
                      "receipts",
                      "Connect a collection to its source",
                      "Separate receipts, allocations and customer balances",
                    ],
                    [
                      "support",
                      "Close the loop with care",
                      "Named owners and a visible support queue",
                    ],
                  ].map(([key, title, description]) => (
                    <button
                      className="ws-shortcut"
                      key={key}
                      onClick={() => navigate(key)}
                    >
                      <span>
                        <strong>{title}</strong>
                        <small>{description}</small>
                      </span>
                      <ArrowUpRight size={18} />
                    </button>
                  ))}
                </section>
              </div>
              <section className="ws-assurance">
                <ShieldCheck size={22} />
                <div>
                  <strong>Clear records. Careful permissions.</strong>
                  <p>
                    Server-authorised actions, transaction-safe acceptance and
                    an append-only activity log form the operations foundation.
                  </p>
                </div>
                <button onClick={() => navigate("audit")}>
                  View activity <ArrowUpRight size={15} />
                </button>
              </section>
            </>
          ) : ["content", "reviews"].includes(module) ? (
            <ContentStudio
              preview={mode === "preview"}
              reviews={module === "reviews"}
            />
          ) : module === "delivery" ? (
            <Delivery preview={mode === "preview"} />
          ) : module === "reports" ? (
            <Reports preview={mode === "preview"} />
          ) : module === "people" ? (
            <People preview={mode === "preview"} />
          ) : module === "support" ? (
            <SupportInbox preview={mode === "preview"} />
          ) : module === "settings" ? (
            <SetupPanel module={module} />
          ) : (
            <section className="ws-panel ws-records">
              <div className="ws-table-toolbar">
                <label>
                  <Search size={16} />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    placeholder={t("search")}
                    aria-label={t("search")}
                  />
                </label>
                <div>
                  <span>
                    {mode === "preview"
                      ? rows.length
                      : query.data?.data?.total || 0}{" "}
                    records
                  </span>
                  <button
                    aria-label={t("refresh")}
                    disabled={mode === "preview"}
                    onClick={() => void query.refetch()}
                  >
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>
              <div className="ws-table-scroll">
                <table>
                  <thead>
                    {table.getHeaderGroups().map((g) => (
                      <tr key={g.id}>
                        {g.headers.map((h) => (
                          <th key={h.id} scope="col">
                            {h.isPlaceholder ? null : (
                              <table.FlexRender header={h} />
                            )}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody>
                    {table.getRowModel().rows.map((row) => (
                      <tr key={row.id}>
                        {row.getAllCells().map((c) => (
                          <td key={c.id}>{<table.FlexRender cell={c} />}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!rows.length && (
                <div className="ws-empty">
                  <Compass size={32} />
                  <h3>{t("empty")}</h3>
                  <p>
                    Create the first record to start this part of the pilot.
                  </p>
                </div>
              )}
              <div className="ws-pagination">
                <span>
                  {mode === "preview"
                    ? "Synthetic preview · no live actions"
                    : "Updated " +
                      new Date(
                        query.data?.data?.updated_at || Date.now(),
                      ).toLocaleTimeString(locale)}
                </span>
                <div>
                  <button
                    disabled={page === 0 || mode === "preview"}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft size={14} />
                    {t("previous")}
                  </button>
                  <span>{page + 1}</span>
                  <button
                    disabled={
                      mode === "preview" ||
                      (page + 1) * 25 >= (query.data?.data?.total || 0)
                    }
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t("next")}
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </section>
          )}
          <div className="ws-footer-note">
            Leo workspace · Navigation translations are drafts pending fluent
            review. Detailed operational copy is currently English.
          </div>
        </main>
      </div>
      <Dialog.Root
        open={login}
        onOpenChange={(open) => {
          setLogin(open);
          setError("");
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="ws-dialog-overlay" />
          <Dialog.Content
            className="ws-dialog"
            dir={locale === "ar" ? "rtl" : "ltr"}
          >
            <Dialog.Title>Welcome to your workspace.</Dialog.Title>
            <Dialog.Description>
              Use a provisioned Leo work account and your authenticator.
              Customer records remain private.
            </Dialog.Description>
            <form onSubmit={handleSubmit(signIn)}>
              {factor ? (
                <label>
                  Authenticator code
                  <input
                    {...register("code", {
                      required: true,
                      pattern: /^\d{6}$/,
                    })}
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    maxLength={6}
                  />
                </label>
              ) : (
                <>
                  <label>
                    Work email
                    <input
                      {...register("email", { required: true })}
                      type="email"
                      autoComplete="username"
                    />
                  </label>
                  <label>
                    Password
                    <input
                      {...register("password", { required: true })}
                      type="password"
                      autoComplete="current-password"
                    />
                  </label>
                </>
              )}
              {error && (
                <p className="ws-form-error" role="alert">
                  {error}
                </p>
              )}
              <button className="ws-button primary" disabled={busy}>
                {busy
                  ? "Checking your account…"
                  : factor
                    ? "Verify & open workspace"
                    : "Sign in"}
                <ArrowRight size={16} />
              </button>
              {factor && (
                <button
                  type="button"
                  className="ws-text-button"
                  onClick={() => {
                    setFactor(null);
                    reset();
                    setError("");
                  }}
                >
                  Use another account
                </button>
              )}
            </form>
            <Dialog.Close
              className="ws-dialog-close"
              aria-label="Close sign-in"
            >
              <X size={20} />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <RecordDialog
        action={command}
        onClose={() => setCommand(null)}
        onSaved={() => {
          setCommand(null);
          setNotice("Record saved to the shared workspace.");
          void cache.invalidateQueries({ queryKey: ["workspace"] });
        }}
        locale={locale}
      />
    </div>
  );
}
function SetupPanel({ module }: { module: string }) {
  const content: Record<string, [string, string, string[]]> = {
    settings: [
      "A connected foundation, built with care.",
      "Use a dedicated staging Supabase project before real customer operations.",
      [
        "Apply the three versioned migrations in order.",
        "Set the Supabase URL, anon key, server-only service key and exact site origin.",
        "Provision staff profiles with role and verified TOTP factor.",
        "Run the SQL permissions, money and concurrency checks.",
        "Approve retention, backups, recovery and pilot workflows.",
      ],
    ],
    content: [
      "One story. Every language.",
      "The content studio is planned; publishing is not active in this release.",
      [
        "Draft → Review → Published → Archived",
        "Versioned pages, package content and blog articles",
        "Six-language editorial review and expiry fallback",
        "Approved media and accessible descriptions",
      ],
    ],
    reviews: [
      "Earned trust, carefully shared.",
      "The review module is planned; no fabricated review records are shown.",
      [
        "Request reviews after completed experiences",
        "Verify ownership and completed booking eligibility",
        "Moderation with history and customer photo permission",
        "Private complaint follow-up and staff response",
      ],
    ],
    people: [
      "The right access, for every person.",
      "Role management is administrator-provisioned during the pilot.",
      [
        "Separate identities, roles and record assignments",
        "MFA verification for staff access",
        "No public staff signup or self-granted roles",
        "Enrollment, recovery and revocation still need staging validation",
      ],
    ],
  };
  const [title, description, items] = content[module] || content.settings;
  return (
    <section className="ws-panel ws-setup">
      <span className="ws-eyebrow">
        {module === "settings" ? "STAGING CHECKLIST" : "PLANNED MODULE"}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {items.map((item, i) => (
        <div key={item}>
          <span>{String(i + 1).padStart(2, "0")}</span>
          {item}
        </div>
      ))}
    </section>
  );
}
function RecordDialog({
  action,
  onClose,
  onSaved,
  locale,
}: {
  action: string | null;
  onClose: () => void;
  onSaved: () => void;
  locale: Locale;
}) {
  const { register, handleSubmit, reset, watch } = useForm<
    Record<string, string>
  >({
    defaultValues: {
      currency: "INR",
      kind: "tour",
      people: "2",
      timezone: "Asia/Kolkata",
      locale,
      priority: "normal",
    },
  });
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const pending = useRef<{ payload: string; key: string } | null>(null);
  const resolved = action?.startsWith("followup:")
    ? "enquiry.update"
    : action?.startsWith("accept:")
      ? "quote.accept"
      : action?.startsWith("revise:")
        ? "quote.revise"
        : action?.startsWith("cancel-booking:")
          ? "booking.cancel"
        : action;
  const deps =
    resolved === "quote.create"
      ? ["enquiries", "departures"]
      : resolved === "departure.create"
        ? ["packages"]
        : resolved === "receipt.record"
          ? ["bookings", "events"]
          : resolved === "case.create"
            ? ["enquiries"]
            : [];
  const lookups = useQueries({
    queries: deps.map((module) => ({
      queryKey: ["workspace", "form-options", module],
      queryFn: () => request(`/api/admin?module=${module}&size=100`),
      enabled: !!action,
      staleTime: 0,
    })),
  });
  useEffect(() => {
    reset({
      currency: "INR",
      kind: "tour",
      people: "2",
      timezone: "Asia/Kolkata",
      locale,
      priority: "normal",
    });
    setError("");
    pending.current = null;
  }, [action, locale, reset]);
  const lookup = (module: string): Row[] =>
    lookups[deps.indexOf(module)]?.data?.data?.rows || [];
  type F = {
    name: string;
    label: string;
    type?: string;
    options?: { value: string; label: string }[];
    optional?: boolean;
  };
  let inputs: F[] = [];
  const versionFields: F[] = [
    { name: "amount", label: "Confirmed quote value", type: "text" },
    {
      name: "currency",
      label: "Currency",
      options: ["INR", "EUR", "USD", "AED"].map((v) => ({
        value: v,
        label: v,
      })),
    },
    { name: "people", label: "People / seats", type: "number" },
    {
      name: "expires_at",
      label: "Expires at (your local timezone)",
      type: "datetime-local",
    },
    {
      name: "scope",
      label: "Approved scope, inclusions and terms",
      type: "textarea",
    },
  ];
  if (resolved === "enquiry.create")
    inputs = [
      { name: "name", label: "Customer name" },
      { name: "email", label: "Email", type: "email", optional: true },
      { name: "phone", label: "Phone", type: "tel", optional: true },
      { name: "interest", label: "Trip or event interest" },
      { name: "next_action", label: "Next action" },
      { name: "timezone", label: "Customer timezone" },
      {
        name: "locale",
        label: "Preferred language",
        options: locales.map((l) => ({ value: l, label: languageNames[l] })),
      },
    ];
  if (resolved === "enquiry.update")
    inputs = [
      { name: "next_action", label: "Next action" },
      {
        name: "status",
        label: "Status",
        options: ["new", "contacted", "quoted", "closed"].map((value) => ({
          value,
          label: human(value),
        })),
      },
    ];
  if (resolved === "departure.create")
    inputs = [
      {
        name: "package_id",
        label: "Package",
        options: lookup("packages").map((r) => ({
          value: String(r.id),
          label: String(r.title),
        })),
      },
      {
        name: "starts_at",
        label: "Starts at (your local timezone)",
        type: "datetime-local",
      },
      { name: "capacity", label: "Seat capacity", type: "number" },
      {
        name: "verified_supply",
        label: "Supply verification",
        options: [
          { value: "false", label: "Unconfirmed — request to book only" },
          { value: "true", label: "Verified — permits confirmation" },
        ],
      },
    ];
  if (resolved === "quote.create")
    inputs = [
      {
        name: "enquiry_id",
        label: "Assigned enquiry",
        options: lookup("enquiries")
          .filter((r) => !["won", "closed"].includes(String(r.status)))
          .map((r) => ({
            value: String(r.id),
            label: `${r.name} · ${r.interest}`,
          })),
      },
      {
        name: "kind",
        label: "Quote type",
        options: [
          { value: "tour", label: "Tour booking" },
          { value: "event", label: "Event project" },
        ],
      },
      ...(watch("kind") !== "event"
        ? [
            {
              name: "departure_id",
              label: "Departure",
              options: lookup("departures").map((r) => ({
                value: String(r.id),
                label: `${r.title} · ${r.confirmed_seats}/${r.capacity} seats · ${r.verified_supply ? "verified" : "unconfirmed"}`,
              })),
            },
          ]
        : []),
      ...versionFields,
    ];
  if (resolved === "quote.revise") inputs = versionFields;
  if (resolved === "quote.accept")
    inputs = [
      {
        name: "acceptance_note",
        label: "Customer acceptance evidence",
        type: "textarea",
      },
    ];
  if (resolved === "booking.cancel")
    inputs = [
      {
        name: "reason",
        label: "Cancellation reason",
        type: "textarea",
      },
    ];
  if (resolved === "receipt.record")
    inputs = [
      {
        name: "target",
        label: "Booking or event project",
        options: [
          ...lookup("bookings")
            .filter((r) => r.status === "confirmed")
            .map((r) => ({
              value: `tour:${r.id}`,
              label: `Tour · ${r.name} · ${r.title}`,
            })),
          ...lookup("events")
            .filter((r) => r.status !== "cancelled")
            .map((r) => ({
              value: `event:${r.id}`,
              label: `Event · ${r.title}`,
            })),
        ],
      },
      { name: "amount", label: "Received amount" },
      {
        name: "currency",
        label: "Currency",
        options: ["INR", "EUR", "USD", "AED"].map((v) => ({
          value: v,
          label: v,
        })),
      },
      { name: "reference", label: "Unique bank/manual receipt reference" },
    ];
  if (resolved === "case.create")
    inputs = [
      {
        name: "contact_id",
        label: "Customer",
        options: Array.from(
          new Map(
            lookup("enquiries").map((r) => [
              r.contact_id,
              { value: String(r.contact_id), label: String(r.name) },
            ]),
          ).values(),
        ),
      },
      { name: "subject", label: "Support request", type: "textarea" },
      {
        name: "priority",
        label: "Priority",
        options: [
          { value: "normal", label: "Normal" },
          {
            value: "urgent",
            label: "Urgent — also use the approved duty route",
          },
        ],
      },
    ];
  async function submit(values: Record<string, string>) {
    setError("");
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {};
      for (const f of inputs) payload[f.name] = values[f.name]?.trim() || "";
      if (resolved === "quote.create" || resolved === "quote.revise") {
        payload.total_minor = parseMinor(String(payload.amount));
        delete payload.amount;
        payload.people = Number(payload.people);
        payload.expires_at = new Date(String(payload.expires_at)).toISOString();
        if (resolved === "quote.create" && payload.kind === "event")
          payload.departure_id = "";
        if (resolved === "quote.revise") payload.id = action!.split(":")[1];
      }
      if (resolved === "departure.create") {
        payload.starts_at = new Date(String(payload.starts_at)).toISOString();
        payload.capacity = Number(payload.capacity);
        payload.verified_supply = payload.verified_supply === "true";
      }
      if (resolved === "quote.accept") {
        payload.id = action!.split(":")[1];
        payload.version_id = action!.split(":")[2];
      }
      if (resolved === "enquiry.update") payload.id = action!.split(":")[1];
      if (resolved === "booking.cancel") payload.booking_id = action!.split(":")[1];
      if (resolved === "receipt.record") {
        const [kind, id] = String(payload.target).split(":");
        delete payload.target;
        payload.kind = kind;
        payload.id = id;
        payload.amount_minor = parseMinor(String(payload.amount));
        delete payload.amount;
      }
      const signature = JSON.stringify({ action: resolved, payload });
      if (pending.current?.payload !== signature)
        pending.current = { payload: signature, key: crypto.randomUUID() };
      if (resolved === "booking.cancel") {
        await request("/api/capacity", {
          action: resolved,
          key: pending.current.key,
          payload,
        });
        onSaved();
        return;
      }
      const parsed = commandSchema.safeParse({
        action: resolved,
        key: pending.current.key,
        payload,
      });
      if (!parsed.success)
        throw new Error(
          parsed.error.issues
            .slice(0, 3)
            .map((i) => `${human(String(i.path.at(-1)))}: ${i.message}`)
            .join(" · "),
        );
      await request("/api/admin", parsed.data);
      onSaved();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Record was not saved. Retry unchanged data to avoid duplicate effects.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog.Root
      open={!!action}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="ws-dialog-overlay" />
        <Dialog.Content
          className="ws-dialog ws-record-dialog"
          dir={locale === "ar" ? "rtl" : "ltr"}
        >
          <Dialog.Title>
            {human(resolved || "New record").replace(".", " · ")}
          </Dialog.Title>
          <Dialog.Description>
            {resolved === "quote.accept"
              ? "Record a customer decision only when you have their explicit acceptance. This does not simulate customer consent."
              : "Changes are authorised and saved transactionally to the shared database."}
          </Dialog.Description>
          {lookups.some((q) => q.isError) && (
            <p className="ws-form-error" role="alert">
              Unable to load linked records. Check your role and database
              connection.
            </p>
          )}
          <form onSubmit={handleSubmit(submit)}>
            <div className="ws-form-grid">
              {inputs.map((f) => (
                <label
                  key={f.name}
                  className={f.type === "textarea" ? "wide" : ""}
                >
                  {f.label}
                  {f.optional && <small>Optional</small>}
                  {f.options ? (
                    <select
                      required={!f.optional}
                      {...register(f.name, { required: !f.optional })}
                    >
                      <option value="" disabled>
                        Select…
                      </option>
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : f.type === "textarea" ? (
                    <textarea
                      required
                      {...register(f.name, { required: true })}
                      rows={3}
                      maxLength={4000}
                    />
                  ) : (
                    <input
                      required={!f.optional}
                      {...register(f.name, { required: !f.optional })}
                      type={f.type || "text"}
                      min={f.type === "number" ? 1 : undefined}
                      max={f.type === "number" ? 10000 : undefined}
                      maxLength={f.type === "number" ? undefined : 500}
                    />
                  )}
                </label>
              ))}
            </div>
            {error && (
              <p className="ws-form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="ws-button primary"
              disabled={busy || lookups.some((q) => q.isPending || q.isError)}
            >
              {busy ? "Saving…" : "Save to workspace"}
              <CheckCircle2 size={16} />
            </button>
            <p className="ws-form-note">
              Retrying unchanged data uses the same command key. No email or
              payment request is sent by this action.
            </p>
          </form>
          <Dialog.Close
            className="ws-dialog-close"
            disabled={busy}
            aria-label="Close record form"
          >
            <X size={20} />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
