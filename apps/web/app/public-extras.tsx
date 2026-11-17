"use client";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Check,
  Globe,
  Moon,
  Sun,
  Star,
  Pause,
  Play,
} from "lucide-react";
import { fieldNotes, type PublicContent } from "./public-content";
import { languageNames, locales, type Locale } from "./admin/messages";
import "./public-extras.css";
export const publicLabels = {
  en: {
    login: "Login",
    customerLogin: "Customer login",
    adminLogin: "Admin login",
    journeys: "Explore journeys",
    events: "Events & celebrations",
    about: "The Leo way",
    portal: "My journeys",
    plan: "Let’s plan something",
    journal: "Field notes",
    reviews: "Traveller stories",
    faq: "A little clarity before you go",
    theme: "Appearance",
    language: "Language",
  },
  de: {
    login: "Anmelden",
    customerLogin: "Kundenlogin",
    adminLogin: "Admin-Login",
    journeys: "Reisen entdecken",
    events: "Events & Feiern",
    about: "Der Leo-Weg",
    portal: "Meine Reisen",
    plan: "Gemeinsam planen",
    journal: "Reisenotizen",
    reviews: "Reisegeschichten",
    faq: "Gut vorbereitet auf die Reise",
    theme: "Darstellung",
    language: "Sprache",
  },
  ar: {
    login: "تسجيل الدخول",
    customerLogin: "دخول العملاء",
    adminLogin: "دخول الإدارة",
    journeys: "اكتشف الرحلات",
    events: "الفعاليات والاحتفالات",
    about: "أسلوب ليو",
    portal: "رحلاتي",
    plan: "لنخطط معاً",
    journal: "مذكرات السفر",
    reviews: "قصص المسافرين",
    faq: "إجابات قبل رحلتك",
    theme: "المظهر",
    language: "اللغة",
  },
  ml: {
    login: "ലോഗിൻ",
    customerLogin: "കസ്റ്റമർ ലോഗിൻ",
    adminLogin: "അഡ്മിൻ ലോഗിൻ",
    journeys: "യാത്രകൾ കണ്ടെത്തൂ",
    events: "പരിപാടികളും ആഘോഷങ്ങളും",
    about: "ലിയോയുടെ വഴി",
    portal: "എന്റെ യാത്രകൾ",
    plan: "ഒരുമിച്ച് ആസൂത്രണം ചെയ്യാം",
    journal: "യാത്രാക്കുറിപ്പുകൾ",
    reviews: "യാത്രക്കാരുടെ കഥകൾ",
    faq: "യാത്രയ്ക്ക് മുമ്പ് അറിയാം",
    theme: "രൂപം",
    language: "ഭാഷ",
  },
  hi: {
    login: "लॉगिन",
    customerLogin: "ग्राहक लॉगिन",
    adminLogin: "एडमिन लॉगिन",
    journeys: "यात्राएँ खोजें",
    events: "कार्यक्रम और उत्सव",
    about: "लियो का अंदाज़",
    portal: "मेरी यात्राएँ",
    plan: "मिलकर योजना बनाएँ",
    journal: "यात्रा के पन्ने",
    reviews: "यात्रियों की कहानियाँ",
    faq: "यात्रा से पहले जानें",
    theme: "रंग रूप",
    language: "भाषा",
  },
  ta: {
    login: "உள்நுழைவு",
    customerLogin: "வாடிக்கையாளர் உள்நுழைவு",
    adminLogin: "நிர்வாக உள்நுழைவு",
    journeys: "பயணங்களைக் கண்டறியுங்கள்",
    events: "நிகழ்வுகளும் கொண்டாட்டங்களும்",
    about: "லியோவின் வழி",
    portal: "எனது பயணங்கள்",
    plan: "ஒன்றாகத் திட்டமிடலாம்",
    journal: "பயணக் குறிப்புகள்",
    reviews: "பயணிகளின் கதைகள்",
    faq: "பயணத்திற்கு முன் தெளிவு",
    theme: "தோற்றம்",
    language: "மொழி",
  },
};
export function PublicPreferences({
  locale,
  onLocale,
}: {
  locale: Locale;
  onLocale: (l: Locale) => void;
}) {
  const [theme, setTheme] = useState("system"),
    [motionPaused, setMotionPaused] = useState(false),
    [motionLoaded, setMotionLoaded] = useState(false);
  useEffect(() => {
    try {
      setMotionPaused(localStorage.getItem("leo-public-motion") === "paused");
    } catch {}
    setMotionLoaded(true);
    try {
      const saved = localStorage.getItem("leo-public-theme") || "system";
      setTheme(saved);
    } catch {}
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () =>
      (document.documentElement.dataset.publicTheme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme);
    update();
    media.addEventListener("change", update);
    try {
      localStorage.setItem("leo-public-theme", theme);
    } catch {}
    return () => {
      media.removeEventListener("change", update);
      delete document.documentElement.dataset.publicTheme;
    };
  }, [theme]);
  useEffect(() => {
    if (!motionLoaded) return;
    document.documentElement.dataset.motionPaused = String(motionPaused);
    try {
      localStorage.setItem(
        "leo-public-motion",
        motionPaused ? "paused" : "playing",
      );
    } catch {}
    window.dispatchEvent(new Event("leo-motion-change"));
  }, [motionPaused, motionLoaded]);
  return (
    <div className="public-preferences">
      <label>
        <Globe size={14} />
        <select
          aria-label={publicLabels[locale].language}
          value={locale}
          onChange={(e) => onLocale(e.target.value as Locale)}
        >
          {locales.map((l) => (
            <option key={l} value={l}>
              {languageNames[l]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {theme === "dark" ? <Moon size={14} /> : <Sun size={14} />}
        <select
          aria-label={publicLabels[locale].theme}
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
        >
          <option value="system">Auto</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <button
        type="button"
        className="public-motion-toggle"
        aria-label={
          motionPaused ? "Resume website motion" : "Pause website motion"
        }
        title={motionPaused ? "Resume motion" : "Pause motion"}
        aria-pressed={motionPaused}
        onClick={() => setMotionPaused((p) => !p)}
      >
        {motionPaused ? <Play size={14} /> : <Pause size={14} />}
      </button>
    </div>
  );
}
export function PublicSections({
  content,
  locale,
  enquire,
}: {
  content: PublicContent;
  locale: Locale;
  enquire: (s: string) => void;
}) {
  const stories = content.stories.length ? content.stories : fieldNotes;
  return (
    <>
      <section className="section field-notes" id="journal">
        <div className="section-top">
          <div>
            <span className="eyebrow rust">THE WORLD, A LITTLE CLOSER</span>
            <h2>
              {publicLabels[locale].journal}
              <em> / from Leo</em>
            </h2>
          </div>
          <p>
            Ideas, practical details and a different way of looking at the
            journey.
          </p>
        </div>
        <div className="notes-grid">
          {stories.slice(0, 3).map((s, i) => (
            <a className="note-card" href={`/journal/${s.slug}`} key={s.slug}>
              <div className="note-image">
                <img
                  loading="lazy"
                  src={s.image || fieldNotes[i % 3].image}
                  alt=""
                />
                <span>0{i + 1}</span>
              </div>
              <div className="note-meta">
                {s.category || "FROM THE LEO JOURNAL"}
                <ArrowUpRight size={18} />
              </div>
              <h3>{s.title}</h3>
              <p>{s.summary}</p>
              <span className="note-read">
                Read the story <ArrowUpRight size={14} />
              </span>
            </a>
          ))}
        </div>
      </section>
      <section className="section traveller-stories" id="reviews">
        <div>
          <span className="eyebrow rust">THE PEOPLE MAKE THE JOURNEY</span>
          <h2>
            {publicLabels[locale].reviews}
            <br />
            <em>Memories worth sharing.</em>
          </h2>
          <p>
            Feedback belongs to the people who travelled. Published reviews are
            connected to a Leo booking or event and reviewed before appearing
            here.
          </p>
          <button
            className="text-link"
            onClick={() => enquire("Share feedback about my Leo experience")}
          >
            Share your experience <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="review-list">
          {content.reviews.length ? (
            content.reviews.slice(0, 3).map((r) => (
              <figure key={r.id}>
                <div
                  className="review-stars"
                  aria-label={`${r.rating} out of 5 stars`}
                >
                  {Array.from({ length: r.rating }, (_, i) => (
                    <Star key={i} size={15} fill="currentColor" />
                  ))}
                </div>
                <blockquote>“{r.body}”</blockquote>
                <figcaption>
                  <span>{r.display_name.slice(0, 1)}</span>
                  <div>
                    {r.display_name}
                    <small>
                      <Check size={11} />
                      Linked to a Leo experience
                    </small>
                  </div>
                </figcaption>
              </figure>
            ))
          ) : (
            <div className="review-invitation">
              <span className="review-mark">“</span>
              <h3>
                Your story could
                <br />
                be the next one.
              </h3>
              <p>
                Our customer review collection is being prepared. We’ll share
                approved traveller feedback here as it becomes available.
              </p>
              <span className="eyebrow">
                REAL EXPERIENCES. NO INVENTED RATINGS.
              </span>
            </div>
          )}
        </div>
      </section>
      <section className="section public-faq" id="questions">
        <div>
          <span className="eyebrow rust">BEFORE YOUR NEXT CHAPTER</span>
          <h2>{publicLabels[locale].faq}</h2>
          <p>Still curious? Leo is a conversation away.</p>
        </div>
        <div>
          {[
            [
              "How do I book a journey?",
              "Choose a journey and tell us your dates, group size and preferences. The team will confirm availability and send a written quote with inclusions, payment schedule and terms. An enquiry does not reserve a seat.",
            ],
            [
              "Can you tailor a trip for my group?",
              "Yes. Share your preferred destinations, dates, pace and budget range. Private journeys, corporate retreats and event travel are planned through a custom proposal.",
            ],
            [
              "Are the website prices final?",
              "Prices shown are starting estimates. Your final quote confirms the dates, accommodation, transport, inclusions, currency and any applicable charges before you accept.",
            ],
            [
              "What happens if my plans change?",
              "Ask the team for the cancellation and amendment terms attached to your quote before paying. Supplier rules and travel dates can affect the options available.",
            ],
            [
              "Can I speak to a real person?",
              "Open Leo, share your basic details and request a real agent. When live chat is connected, the conversation stays inside the website. You can also reach the team using the separate WhatsApp button.",
            ],
            [
              "Do you organise weddings and corporate events?",
              "Yes. We begin with the guest count, dates, location, budget range and your priorities, then prepare a proposal with scope and supplier arrangements.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
