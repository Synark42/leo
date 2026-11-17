"use client";
import { useEffect } from "react";
export default function MotionPhotography() {
  useEffect(() => {
    const root = document.querySelector(".immersive-site");
    if (!root) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const visible = new Set<HTMLElement>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) visible.add(el);
          else visible.delete(el);
        }
        schedule();
      },
      { rootMargin: "60px" },
    );
    const known = new Set<HTMLElement>();
    function discover() {
      root
        ?.querySelectorAll<HTMLElement>(".trip-photo,.note-image")
        .forEach((el) => {
          if (!known.has(el)) {
            known.add(el);
            observer.observe(el);
          }
        });
    }
    function paint() {
      frame = 0;
      if (
        media.matches ||
        document.documentElement.dataset.motionPaused === "true"
      )
        return;
      for (const el of visible) {
        const r = el.getBoundingClientRect();
        const offset = Math.max(
          -1,
          Math.min(
            1,
            (r.top + r.height / 2 - window.innerHeight / 2) /
              window.innerHeight,
          ),
        );
        el.style.setProperty("--picture-shift", `${offset * 22}px`);
      }
    }
    function schedule() {
      if (
        !frame &&
        !media.matches &&
        document.documentElement.dataset.motionPaused !== "true"
      )
        frame = requestAnimationFrame(paint);
    }
    function reset() {
      for (const el of known) el.style.removeProperty("--picture-shift");
      schedule();
    }
    discover();
    const mutations = new MutationObserver(discover);
    mutations.observe(root, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    media.addEventListener("change", reset);
    window.addEventListener("leo-motion-change", reset);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", reset);
      window.removeEventListener("leo-motion-change", reset);
      for (const el of known) el.style.removeProperty("--picture-shift");
    };
  }, []);
  return null;
}
