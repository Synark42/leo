"use client";
import { useState, useEffect, useRef } from "react";
import {
  PublicPreferences,
  PublicSections,
  publicLabels,
} from "./public-extras";
import type { PublicContent } from "./public-content";
import { locales, type Locale } from "./admin/messages";
import MotionPhotography from "./components/motion-photography";
import MotionChapters, { CelebrationWorld } from "./components/motion-chapters";
import "./immersive.css";
import AccessibleDialog from "./components/accessible-dialog";
import LeoAssistant from "./leo-assistant";
import CinematicHero, { JourneyTrail, LandingMotion } from "./cinematic-hero";
import {
  ArrowUpRight,
  Compass,
  Mountain,
  MapPin,
  Users,
  Menu,
  X,
  Check,
  Globe,
  ShieldCheck,
  Heart,
  CheckCircle2,
  Sun,
} from "lucide-react";
type Trip = {
  id: string;
  title: string;
  region: string;
  tag: string;
  days: string;
  price: number;
  image: string;
  size: string;
  currency?: string;
};
const fallbackTrips: Trip[] = [
  {
    id: "spiti",
    title: "Spiti, the road less taken",
    region: "North India",
    tag: "BULLET EXPEDITION",
    days: "8 days · 7 nights",
    price: 28900,
    image:
      "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=85",
    size: "12 explorers",
  },
  {
    id: "kerala",
    title: "A little slower in Kerala",
    region: "South India",
    tag: "NATURE & SLOW LIVING",
    days: "5 days · 4 nights",
    price: 18900,
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=85",
    size: "Private journey",
  },
  {
    id: "meghalaya",
    title: "Find your wild in Meghalaya",
    region: "North East India",
    tag: "OFFBEAT ADVENTURE",
    days: "6 days · 5 nights",
    price: 24900,
    image:
      "https://images.unsplash.com/photo-1518002054494-3a6f94352e9d?auto=format&fit=crop&w=1000&q=85",
    size: "10 explorers",
  },
  {
    id: "bali",
    title: "Bali, beyond the postcard",
    region: "International",
    tag: "ISLAND ESCAPE",
    days: "6 days · 5 nights",
    price: 42900,
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=85",
    size: "Private journey",
  },
];
const money = (n: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(n);
function Brand({ light = false }: { light?: boolean }) {
  return (
    <a
      href="/"
      className={`brand ${light ? "light" : ""}`}
      aria-label="Leo Events and Tours home"
    >
      <span className="brand-shield">
        L<span>✦</span>
      </span>
      <span className="brand-type">
        leo<span>EVENTS & TOURS</span>
      </span>
    </a>
  );
}
export default function Home() {
  const [locale, setLocale] = useState<Locale>("en"),
    [content, setContent] = useState<PublicContent>({
      stories: [],
      banner: null,
      reviews: [],
    }),
    [sending, setSending] = useState(false),
    [formError, setFormError] = useState("");
  const [catalogueLoading, setCatalogueLoading] = useState(true),
    [catalogueError, setCatalogueError] = useState(false);
  const pendingEnquiry = useRef<{ payload: string; key: string } | null>(null);
  const labels = publicLabels[locale];
  const trips: Trip[] = content.packages
    ? content.packages.map((p) => ({
        id: p.slug,
        title: p.title,
        region: p.region,
        tag: p.tag,
        days: `${p.duration_days} days · ${Math.max(0, p.duration_days - 1)} nights`,
        price: Number(p.price_minor) / 100,
        currency: p.currency,
        image: p.image_url || fallbackTrips[0].image,
        size: p.group_style,
      }))
    : process.env.NEXT_PUBLIC_SUPABASE_URL
      ? []
      : fallbackTrips;
  useEffect(() => {
    const plan = new URLSearchParams(window.location.search).get("plan");
    if (plan) {
      setModal(plan.slice(0, 500));
      setSent(false);
    }
  }, []);
  useEffect(() => {
    try {
      const l = localStorage.getItem("leo-public-locale");
      if (locales.includes(l as Locale)) setLocale(l as Locale);
    } catch {}
    fetch("/api/public")
      .then((r) => {
        if (!r.ok) throw new Error("Catalogue unavailable");
        return r.json();
      })
      .then((d) => {
        if (d) setContent(d);
      })
      .catch(() => setCatalogueError(true))
      .finally(() => setCatalogueLoading(false));
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem("leo-public-locale", locale);
    } catch {}
    return () => {
      document.documentElement.dir = "ltr";
    };
  }, [locale]);
  const [menu, setMenu] = useState(false),
    [filter, setFilter] = useState("All journeys"),
    [modal, setModal] = useState<string | null>(null),
    [sent, setSent] = useState(false),
    [loaded, setLoaded] = useState(false),
    [notice, setNotice] = useState(""),
    [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("leo-saved") || "[]");
      if (Array.isArray(stored))
        setSaved(
          stored.filter(
            (v: unknown): v is string =>
              typeof v === "string" && v.length <= 100,
          ),
        );
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem("leo-saved", JSON.stringify(saved));
      } catch {
        setNotice(
          "Browser storage unavailable. Saved journeys last only for this session.",
        );
      }
  }, [saved, loaded]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        document.getElementById("landing-menu-toggle")?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  function enquire(interest: string) {
    setMenu(false);
    setSent(false);
    setFormError("");
    pendingEnquiry.current = null;
    setModal(interest);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get("name")).trim(),
      email: String(f.get("email")).trim(),
      phone: String(f.get("phone")).trim(),
      interest: modal || "Custom journey",
      message: String(f.get("message")).trim(),
      locale,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      consent: true,
    };
    const serial = JSON.stringify(payload);
    if (pendingEnquiry.current?.payload !== serial)
      pendingEnquiry.current = { payload: serial, key: crypto.randomUUID() };
    setSending(true);
    setFormError("");
    try {
      const r = await fetch("/api/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, key: pendingEnquiry.current.key }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to send. Please retry.");
      setSent(true);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to send your enquiry. Please retry.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="public-home immersive-site">
        <LandingMotion />
        <MotionPhotography />
        <header>
          <Brand />
          <nav
            id="landing-navigation"
            aria-label="Main navigation"
            className={menu ? "open" : ""}
          >
            <a href="#journeys" onClick={() => setMenu(false)}>
              {labels.journeys}
            </a>
            <a href="#events" onClick={() => setMenu(false)}>
              {labels.events}
            </a>
            <a href="#about" onClick={() => setMenu(false)}>
              {labels.about}
            </a>
            <a href="#journal" onClick={() => setMenu(false)}>
              {labels.journal}
            </a>
            <PublicPreferences locale={locale} onLocale={setLocale} />
          </nav>
          <button
            className="landing-login-button"
            aria-haspopup="dialog"
            onClick={() => {
              setMenu(false);
              setModal("Login options");
            }}
          >
            {labels.login}
            <ArrowUpRight size={15} />
          </button>
          <button
            className="button dark header-cta"
            onClick={() => enquire("A tailor-made journey")}
          >
            {labels.plan} <ArrowUpRight size={16} />
          </button>
          <button
            className="mobile-toggle icon-button"
            id="landing-menu-toggle"
            aria-label={menu ? "Close navigation" : "Open navigation"}
            aria-expanded={menu}
            aria-controls="landing-navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </header>
        <main>
          {content.banner && (
            <div className="announcement">
              {content.banner.title}{" "}
              <a href={content.banner.destination}>
                Explore <ArrowUpRight size={13} />
              </a>
            </div>
          )}
          <CinematicHero locale={locale} />
          <JourneyTrail />
          <MotionChapters enquire={enquire} />
          <div className="trust-strip">
            <span>
              <Compass /> Made for the way you travel
            </span>
            <span>
              <Users /> Small groups. Real connections.
            </span>
            <span>
              <ShieldCheck /> With you, every step
            </span>
            <span>
              <Heart /> Local soul. Lasting memories.
            </span>
          </div>
          <section className="journeys section" id="journeys">
            <div className="section-top" data-reveal>
              <div>
                <div className="eyebrow rust">YOUR NEXT CHAPTER</div>
                <h2>
                  Some places call.
                  <br />
                  <em>We help you answer.</em>
                </h2>
              </div>
              <p>
                From the mountains to the coast, the familiar to the faraway.
                <br />
                Find a journey that feels like you.
              </p>
            </div>
            <div className="filter-row">
              <div className="tabs">
                {[
                  "All journeys",
                  "North India",
                  "South India",
                  "North East India",
                  "International",
                ].map((f) => (
                  <button
                    key={f}
                    className={filter === f ? "active" : ""}
                    onClick={() => setFilter(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                className="text-link"
                onClick={() => {
                  setSent(false);
                  setModal("Saved journeys");
                }}
              >
                <Heart size={15} />
                Saved journeys ({saved.length})
              </button>
              <button
                className="text-link"
                onClick={() => enquire("Help choosing a journey")}
              >
                Help me choose <ArrowUpRight size={16} />
              </button>
            </div>
            <div className="landing-journey-status" role="status">
              {catalogueLoading && trips.length === 0 ? (
                "Finding your next story…"
              ) : catalogueError && trips.length === 0 ? (
                <>
                  The journey catalogue is temporarily unavailable.{" "}
                  <button
                    className="text-link"
                    onClick={() => enquire("Help planning a journey")}
                  >
                    Ask Leo to help ↗
                  </button>
                </>
              ) : !trips.some(
                  (t) => filter === "All journeys" || t.region === filter,
                ) ? (
                <>
                  No published journeys in this region yet.{" "}
                  <button
                    className="text-link"
                    onClick={() => enquire(`Custom journey in ${filter}`)}
                  >
                    Plan a custom journey ↗
                  </button>
                </>
              ) : null}
            </div>
            <div className="trip-grid">
              {trips
                .filter((t) => filter === "All journeys" || t.region === filter)
                .map((t) => (
                  <article className="trip-card" data-reveal key={t.id}>
                    <div className="trip-photo">
                      <img
                        src={t.image}
                        alt={`${t.region} landscape`}
                        loading="lazy"
                      />
                      <span className="trip-tag">{t.tag}</span>
                      <button
                        className={`save icon-button ${saved.includes(t.id) ? "selected" : ""}`}
                        aria-pressed={saved.includes(t.id)}
                        aria-label={`${saved.includes(t.id) ? "Unsave" : "Save"} ${t.title}`}
                        onClick={() =>
                          setSaved((s) =>
                            s.includes(t.id)
                              ? s.filter((x) => x !== t.id)
                              : [...s, t.id],
                          )
                        }
                      >
                        <Heart
                          size={18}
                          fill={saved.includes(t.id) ? "currentColor" : "none"}
                        />
                      </button>
                      <div className="trip-location">
                        <MapPin size={13} />
                        {t.region}
                      </div>
                    </div>
                    <div className="trip-meta">
                      <span>{t.days}</span>
                      <span>{t.size}</span>
                    </div>
                    <h3>{t.title}</h3>
                    <div className="trip-footer">
                      <div>
                        <small>Starting from</small>
                        <strong>
                          {money(t.price, t.currency)} <span>/ person</span>
                        </strong>
                      </div>
                      <button
                        aria-label={`Explore ${t.title}`}
                        onClick={() =>
                          window.location.assign(`/journeys/${t.id}`)
                        }
                      >
                        <ArrowUpRight size={23} />
                      </button>
                    </div>
                  </article>
                ))}
            </div>
            <div className="custom-strip" data-reveal>
              <span className="custom-icon">
                <Globe size={25} />
              </span>
              <div>
                <strong>Your kind of journey. Your kind of people.</strong>
                <p>Have a destination in mind? Let’s make it your own.</p>
              </div>
              <button
                className="text-link"
                onClick={() => enquire("Custom private tour")}
              >
                Craft my trip <ArrowUpRight size={19} />
              </button>
            </div>
          </section>
          <section className="events section" id="events">
            <div className="events-copy" data-reveal>
              <div className="eyebrow rust">MORE THAN A MOMENT</div>
              <h2>
                Some days deserve
                <br />a little <em>extraordinary.</em>
              </h2>
              <p>
                Big milestones. Small details. A celebration that’s unmistakably
                yours. We bring the people, the planning, and the magic
                together.
              </p>
              <div className="event-links">
                {[
                  "Destination weddings",
                  "Corporate events & retreats",
                  "Live events & celebrations",
                ].map((s, i) => (
                  <button key={s} onClick={() => enquire(s)}>
                    <span>0{i + 1}</span>
                    {s}
                    <ArrowUpRight size={20} />
                  </button>
                ))}
              </div>
            </div>
            <div className="event-photo" data-reveal>
              <img
                src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=85"
                alt="An intimate outdoor wedding celebration"
                loading="lazy"
              />
              <span className="photo-note">
                You make the memories.
                <br />
                <em>We’ll take care of the rest.</em>
              </span>
              <span className="event-star">✳</span>
            </div>
          </section>
          <CelebrationWorld enquire={enquire} />
          <section className="about section" id="about">
            <div className="about-label" data-reveal>
              <span className="big-star">✳</span>
              <div className="eyebrow rust">THE LEO WAY</div>
            </div>
            <div>
              <h2>
                We’re not just taking you places.
                <br />
                We’re making you <em>feel something.</em>
              </h2>
              <p>
                That first glimpse of the mountains. The laugh around a
                campfire. The room coming alive at your celebration. These are
                the things we plan for.
              </p>
              <div className="values" data-reveal>
                <div>
                  <Mountain />
                  <h3>A little off the beaten path</h3>
                  <p>
                    Local perspectives and thoughtful experiences beyond the
                    checklist.
                  </p>
                </div>
                <div>
                  <Users />
                  <h3>People before itineraries</h3>
                  <p>
                    Real conversations. Personal attention. A plan built around
                    you.
                  </p>
                </div>
                <div>
                  <Sun />
                  <h3>The details, taken care of</h3>
                  <p>
                    From the first hello to the way home, we’re right here with
                    you.
                  </p>
                </div>
              </div>
            </div>
          </section>
          <PublicSections content={content} locale={locale} enquire={enquire} />
          <section className="cta section" data-reveal>
            <span className="eyebrow">GOOD STORIES START WITH A HELLO</span>
            <h2>
              Where shall we
              <br />
              <em>go from here?</em>
            </h2>
            <button
              className="button cream"
              onClick={() => enquire("Let’s create something memorable")}
            >
              Let’s make a plan <ArrowUpRight size={20} />
            </button>
            <div className="cta-compass">
              <Compass />
            </div>
          </section>
        </main>
        <footer>
          <div className="footer-top">
            <div>
              <Brand />
              <p>
                Journeys with soul.
                <br />
                Celebrations with heart.
              </p>
            </div>
            <div>
              <h4>GO SOMEWHERE</h4>
              <a href="#journeys">{labels.journeys}</a>
              <button onClick={() => enquire("Adventure and Bullet trip")}>
                Adventure & Bullet trips
              </button>
              <button onClick={() => enquire("Custom private tour")}>
                Tailor-made travel
              </button>
            </div>
            <div>
              <h4>MAKE A MOMENT</h4>
              <button onClick={() => enquire("Destination wedding")}>
                Destination weddings
              </button>
              <button onClick={() => enquire("Corporate event or retreat")}>
                Corporate experiences
              </button>
              <button onClick={() => enquire("Live event or celebration")}>
                Live events
              </button>
            </div>
            <div>
              <h4>LET’S CONNECT</h4>
              <button onClick={() => enquire("General enquiry")}>
                Start a conversation <ArrowUpRight size={14} />
              </button>
              <a href="#about">Meet the Leo way</a>
              <button onClick={() => setModal("Login options")}>
                {labels.login} <ArrowUpRight size={14} />
              </button>
              <a href="/agent">
                Live agent inbox <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} Leo Events & Tours. Made for
              memorable.
            </span>
            <button
              onClick={() => {
                setSent(false);
                setModal("Privacy & booking information");
              }}
            >
              Privacy & booking information
            </button>
            <span>INDIA · EVERYWHERE</span>
          </div>
        </footer>
      </div>
      <div hidden={!!modal}>
        <LeoAssistant trips={trips} />
      </div>
      {modal && (
        <AccessibleDialog
          title={
            modal === "Login options"
              ? labels.login
              : modal === "Saved journeys"
                ? "Saved journeys"
                : modal === "Privacy & booking information"
                  ? "Privacy and booking information"
                  : "Plan an experience with Leo"
          }
          overlayClass="modal-overlay"
          className="modal landing-dialog"
          onClose={() => {
            if (!sending) setModal(null);
          }}
        >
          <button
            className="close icon-button"
            disabled={sending}
            aria-label="Close dialog"
            onClick={() => setModal(null)}
          >
            <X />
          </button>
          {modal === "Login options" ? (
            <>
              <div className="eyebrow rust">WELCOME TO LEO</div>
              <h2 id="dialog-title">Your next step starts here.</h2>
              <p>Choose where you’d like to sign in.</p>
              <div className="landing-login-choices">
                <a href="/portal">
                  <Compass size={25} />
                  <span>
                    <strong>{labels.customerLogin}</strong>
                    <small>Your journeys, bookings and support.</small>
                  </span>
                  <ArrowUpRight size={20} />
                </a>
                <a href="/admin?login=1">
                  <ShieldCheck size={25} />
                  <span>
                    <strong>{labels.adminLogin}</strong>
                    <small>The private workspace for the Leo team.</small>
                  </span>
                  <ArrowUpRight size={20} />
                </a>
              </div>
            </>
          ) : modal === "Saved journeys" ? (
            <>
              <div className="eyebrow rust">YOUR LITTLE COLLECTION</div>
              <h2 id="dialog-title">Places worth coming back to.</h2>
              <p>
                Saved on this device for inspiration. Saving a journey does not
                reserve a booking.
              </p>
              <div className="landing-saved-list">
                {trips
                  .filter((t) => saved.includes(t.id))
                  .map((t) => (
                    <a key={t.id} href={`/journeys/${t.id}`}>
                      <img src={t.image} alt={t.title} />
                      <span>
                        <strong>{t.title}</strong>
                        <small>
                          {t.region} · {t.days}
                        </small>
                      </span>
                      <ArrowUpRight size={19} />
                    </a>
                  ))}
              </div>
              {!trips.some((t) => saved.includes(t.id)) && (
                <p>
                  No currently published saved journeys. Explore the catalogue
                  and tap a heart to build your collection.
                </p>
              )}
              <button
                className="button dark"
                onClick={() => {
                  setModal(null);
                  document
                    .getElementById("journeys")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Keep exploring <ArrowUpRight size={16} />
              </button>
            </>
          ) : modal === "Privacy & booking information" ? (
            <>
              <div className="eyebrow rust">YOUR INFORMATION</div>
              <h2 id="dialog-title">A little transparency.</h2>
              <p>
                When online enquiries are configured, your name, email, optional
                phone and message are shared with Leo for follow-up. If
                submission is unavailable, the form shows an error and does not
                claim delivery. Saved journey preferences stay in this browser.
                Live-agent conversations use the connected support service.
                Business retention and booking policies require Leo approval
                before launch.
              </p>
              <p>
                Prices are illustrative starting estimates, not confirmed
                offers. Dates, availability, inclusions, deposit rules,
                cancellation terms and support contacts must be confirmed by Leo
                before booking.
              </p>
              <button
                className="button dark"
                onClick={() => {
                  localStorage.removeItem("leo-enquiries");
                  localStorage.removeItem("leo-saved");
                  localStorage.removeItem("leo-operations-v1");
                  setSaved([]);
                  setNotice("Local preview data cleared.");
                  setModal(null);
                }}
              >
                Clear local preview data
              </button>
            </>
          ) : sent ? (
            <div className="success">
              <CheckCircle2 size={52} />
              <div className="eyebrow rust">THE FIRST STEP, TAKEN</div>
              <h2 id="dialog-title">A new story is on the way.</h2>
              <p>
                Your enquiry has reached the Leo workspace. The team can review
                your plans and follow up using the contact details you shared.
              </p>
              <button className="button dark" onClick={() => setModal(null)}>
                Keep exploring <ArrowUpRight size={18} />
              </button>
            </div>
          ) : (
            <>
              <div className="eyebrow rust">LET’S MAKE IT MEMORABLE</div>
              <h2 id="dialog-title">
                Tell us your kind
                <br />
                of <em>extraordinary.</em>
              </h2>
              <p className="modal-interest">{modal}</p>
              <form onSubmit={submit}>
                <label>
                  Your name
                  <input
                    name="name"
                    required
                    maxLength={100}
                    autoFocus
                    placeholder="Alex Morgan"
                  />
                </label>
                <div className="form-grid">
                  <label>
                    Email
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={200}
                      placeholder="alex@example.com"
                    />
                  </label>
                  <label>
                    Phone (optional)
                    <input
                      name="phone"
                      type="tel"
                      maxLength={30}
                      placeholder="+91"
                    />
                  </label>
                </div>
                <label>
                  What do you have in mind?
                  <textarea
                    name="message"
                    required
                    maxLength={2000}
                    rows={3}
                    placeholder="Where, when, how many people… tell us a little."
                  />
                </label>
                <label className="consent">
                  <input type="checkbox" required />I agree to share these
                  details with Leo to respond to this enquiry.
                </label>
                <button
                  type="submit"
                  disabled={sending}
                  className="button orange"
                >
                  {sending ? "Sending…" : "Start the conversation"}{" "}
                  <ArrowUpRight size={18} />
                </button>
                <small className="form-note">
                  Used to respond to your enquiry. No marketing consent is
                  implied.
                </small>
                {formError && (
                  <p role="alert" className="public-form-error">
                    {formError}
                  </p>
                )}
              </form>
            </>
          )}
        </AccessibleDialog>
      )}
      {notice && (
        <div role="status" className="toast">
          <Check size={18} />
          {notice}
        </div>
      )}
    </>
  );
}
