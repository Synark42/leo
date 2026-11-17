"use client";
import { useEffect } from "react";
import HeroVideo from "./components/hero-video";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import "./cinematic.css";
import type { Locale } from "./admin/messages";
const heroCopy = {
  en: {
    kicker: "FOR THE STORIES YOU’LL TELL FOREVER",
    title: ["Your next", "great story", "starts here."],
    intro:
      "Follow the winding road. Find your kind of people. We’ll take care of the extraordinary.",
    action: "Find your next adventure",
  },
  de: {
    kicker: "FÜR GESCHICHTEN, DIE BLEIBEN",
    title: ["Deine nächste", "große Geschichte", "beginnt hier."],
    intro:
      "Folge den Wegen. Finde Menschen, die zu dir passen. Wir kümmern uns um die besonderen Momente.",
    action: "Entdecke dein nächstes Abenteuer",
  },
  ar: {
    kicker: "لحكايات ترويها مدى الحياة",
    title: ["حكايتك", "الرائعة القادمة", "تبدأ هنا."],
    intro:
      "اتبع الطريق المتعرج، والتقِ بمن يشاركونك الشغف. ودع لنا تفاصيل الرحلة الاستثنائية.",
    action: "اكتشف مغامرتك القادمة",
  },
  ml: {
    kicker: "എന്നെന്നും പറയാൻ ഒരു യാത്രാക്കഥ",
    title: ["നിങ്ങളുടെ അടുത്ത", "മനോഹരമായ കഥ", "ഇവിടെ തുടങ്ങുന്നു."],
    intro:
      "പുതിയ വഴികൾ കണ്ടെത്തൂ. മനസ്സിണങ്ങുന്നവരെ കണ്ടുമുട്ടൂ. മനോഹരമായ നിമിഷങ്ങൾ ഞങ്ങൾ ഒരുക്കാം.",
    action: "അടുത്ത സാഹസികയാത്ര കണ്ടെത്തൂ",
  },
  hi: {
    kicker: "उन कहानियों के लिए जो हमेशा याद रहें",
    title: ["आपकी अगली", "खूबसूरत कहानी", "यहाँ शुरू होती है।"],
    intro:
      "नई राहों पर चलें। अपने जैसे लोगों से मिलें। यादगार पलों की तैयारी हम करेंगे।",
    action: "अपना अगला रोमांच खोजें",
  },
  ta: {
    kicker: "என்றும் நினைவில் நிற்கும் கதைகளுக்காக",
    title: ["உங்கள் அடுத்த", "அழகான கதை", "இங்கே தொடங்குகிறது."],
    intro:
      "புதிய பாதைகளில் செல்லுங்கள். மனமொத்தவர்களைச் சந்தியுங்கள். சிறப்பான தருணங்களை நாங்கள் பார்த்துக்கொள்கிறோம்.",
    action: "அடுத்த சாகசத்தைக் கண்டறியுங்கள்",
  },
};

export default function CinematicHero({ locale = "en" }: { locale?: Locale }) {
  const copy = heroCopy[locale];
  return (
    <section className="motion-hero" aria-labelledby="cinematic-heading">
      <HeroVideo />
      <div className="motion-hero-copy">
        <div className="motion-kicker">
          <span /> NOT JUST A DESTINATION. A FEELING.
        </div>
        <h1 id="cinematic-heading">
          {copy.title[0]}
          <br />
          {copy.title[1]}
          <br />
          <em>{copy.title[2]}</em>
        </h1>
        <p>{copy.intro}</p>
        <div className="motion-hero-actions">
          <a href="#journeys" className="button dark">
            {copy.action}
            <ArrowUpRight size={18} />
          </a>
          <a href="#events" className="text-link">
            Make a moment <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="motion-hero-note">
          <span className="motion-note-line" />
          <small>
            THOUGHTFULLY CRAFTED.
            <br />A LITTLE OFF THE ORDINARY.
          </small>
        </div>
      </div>
      <a className="motion-scroll" href="#journey-world">
        <span>SCROLL TO WANDER</span>
        <ArrowDown size={15} />
      </a>
    </section>
  );
}
export function JourneyTrail() {
  return (
    <div className="journey-trail">
      <span>LEAVE THE EVERYDAY</span>
      <div>
        <svg viewBox="0 0 600 65" fill="none" aria-hidden="true">
          <path d="M3 37C80 37 60 7 142 14S201 62 290 39 358 5 420 23 512 49 597 19" />
          <circle cx="3" cy="37" r="3" />
          <circle cx="290" cy="39" r="4" />
          <circle cx="597" cy="19" r="3" />
        </svg>
        <span>the good part is getting there</span>
      </div>
      <span>
        FIND YOUR EXTRAORDINARY <ArrowUpRight size={14} />
      </span>
    </div>
  );
}
export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector(".public-home");
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.08, rootMargin: "0px 0px -25px 0px" },
    );
    const watch = (node: Element) => {
      if (node.matches("[data-reveal]:not(.is-revealed)"))
        observer.observe(node);
      node
        .querySelectorAll("[data-reveal]:not(.is-revealed)")
        .forEach((el) => observer.observe(el));
    };
    root.classList.add("motion-ready");
    watch(root);
    const mutations = new MutationObserver((records) => {
      for (const record of records)
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) watch(node);
        });
    });
    mutations.observe(root, { childList: true, subtree: true });
    const revealAll = () => {
      if (reduced.matches) {
        root.classList.remove("motion-ready");
        observer.disconnect();
        mutations.disconnect();
      }
    };
    reduced.addEventListener("change", revealAll);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      root.classList.remove("motion-ready");
      reduced.removeEventListener("change", revealAll);
    };
  }, []);
  return null;
}
