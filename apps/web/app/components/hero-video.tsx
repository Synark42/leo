"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import "./hero-video.css";
const desktop = "/media/leo-taj-desktop.mp4",
  mobile = "/media/leo-taj-mobile.mp4";
export default function HeroVideo() {
  const container = useRef<HTMLDivElement>(null),
    video = useRef<HTMLVideoElement>(null),
    intent = useRef(false);
  const [profile, setProfile] = useState<"desktop" | "mobile" | null>(null),
    [restricted, setRestricted] = useState(true),
    [globalPaused, setGlobalPaused] = useState(false),
    [manual, setManual] = useState(false),
    [paused, setPaused] = useState(false),
    [visible, setVisible] = useState(true),
    [hidden, setHidden] = useState(false),
    [hasFrame, setHasFrame] = useState(false),
    [playing, setPlaying] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    const screen = window.matchMedia("(max-width: 760px)"),
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const update = () => {
      setProfile(screen.matches ? "mobile" : "desktop");
      setRestricted(reduce.matches || !!connection?.saveData);
    };
    const motion = () => {
      let isPaused = document.documentElement.dataset.motionPaused === "true";
      try {
        if (!document.documentElement.dataset.motionPaused)
          isPaused = localStorage.getItem("leo-public-motion") === "paused";
      } catch {}
      setGlobalPaused(isPaused);
    };
    const visibility = () => setHidden(document.hidden);
    update();
    motion();
    visibility();
    screen.addEventListener("change", update);
    reduce.addEventListener("change", update);
    window.addEventListener("leo-motion-change", motion);
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(
      ([e]) => setVisible(e.isIntersecting),
      { threshold: 0.01 },
    );
    if (container.current) observer.observe(container.current);
    return () => {
      observer.disconnect();
      screen.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
      window.removeEventListener("leo-motion-change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const enabled = !!profile && (!restricted || manual),
    source = enabled ? (profile === "mobile" ? mobile : desktop) : undefined;
  const shouldPlay =
    enabled && !paused && !globalPaused && visible && !hidden && !failed;
  intent.current = shouldPlay;
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let active = true;
    el.muted = true;
    el.defaultMuted = true;
    if (shouldPlay) {
      const promise = el.play();
      promise?.catch(() => {
        if (active) {
          setPlaying(false);
        }
      });
    } else el.pause();
    return () => {
      active = false;
    };
  }, [source, shouldPlay]);
  function toggle() {
    if (playing) {
      setPaused(true);
      video.current?.pause();
      return;
    }
    if (globalPaused) return;
    setManual(true);
    setPaused(false);
    setFailed(false);
    const el = video.current;
    if (el) {
      if (!el.getAttribute("src"))
        el.src = profile === "mobile" ? mobile : desktop;
      if (el.error) el.load();
      el.muted = true;
      intent.current = true;
      void el.play().catch(() => setPlaying(false));
    }
  }
  return (
    <>
      <div className="hero-video-backdrop" ref={container} aria-hidden="true">
        <picture>
          <source
            media="(max-width: 760px)"
            srcSet="/media/leo-taj-mobile-poster.jpg"
          />
          <img
            src="/media/leo-taj-poster.jpg"
            alt=""
            fetchPriority="high"
            className="hero-video-poster"
          />
        </picture>
        <video
          ref={video}
          className={hasFrame ? "is-visible" : ""}
          src={source}
          poster={
            profile === "mobile"
              ? "/media/leo-taj-mobile-poster.jpg"
              : "/media/leo-taj-poster.jpg"
          }
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={() => {
            if (!intent.current) {
              video.current?.pause();
              return;
            }
            setHasFrame(true);
            setPlaying(true);
            setFailed(false);
          }}
          onPause={() => setPlaying(false)}
          onError={() => {
            setFailed(true);
            setHasFrame(false);
            setPlaying(false);
          }}
        />
      </div>
      <div className="hero-video-shade" aria-hidden="true" />
      <div className="hero-video-controls">
        <span>
          {failed
            ? "SCENIC STILL"
            : playing
              ? "A MOMENT IN INDIA"
              : "YOUR NEXT STORY, IN MOTION"}
        </span>
        <button
          type="button"
          onClick={toggle}
          disabled={globalPaused}
          title={
            globalPaused
              ? "Resume website motion in the header preferences"
              : undefined
          }
          aria-label={
            playing ? "Pause background video" : "Play background video"
          }
          aria-pressed={playing}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          <span>{playing ? "Pause video" : "Play video"}</span>
        </button>
      </div>
    </>
  );
}
