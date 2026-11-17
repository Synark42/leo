"use client";
import { useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import ImmersiveScene from "./immersive-scene";
export default function MotionChapters({
  enquire,
}: {
  enquire: (s: string) => void;
}) {
  const [chapter, setChapter] = useState<"archipelago" | "explorer">(
    "archipelago",
  );
  return (
    <section className="motion-chapter" id="journey-world">
      <div className="motion-chapter-heading">
        <span className="motion-section-index">01 — FOLLOW YOUR CURIOSITY</span>
        <h2>
          A different world.
          <br />
          <em>A little more you.</em>
        </h2>
        <p>
          Some journeys take you away.
          <br />
          The best ones bring you closer.
        </p>
      </div>
      <div className="motion-chapter-stage">
        <div className="motion-stage-orbit" />
        <ImmersiveScene kind={chapter} />
        <div className="motion-stage-tag">
          <MapPin size={12} /> A WORLD WAITING TO BE EXPLORED
        </div>
      </div>
      <div className="motion-chapter-footer">
        <div
          className="motion-chapter-switch"
          role="group"
          aria-label="Choose a 3D landscape"
        >
          <button
            aria-pressed={chapter === "archipelago"}
            onClick={() => setChapter("archipelago")}
          >
            01 / Wild places
          </button>
          <button
            aria-pressed={chapter === "explorer"}
            onClick={() => setChapter("explorer")}
          >
            02 / Open roads
          </button>
        </div>
        <button
          className="text-link"
          onClick={() =>
            enquire("A journey inspired by the explorer landscape")
          }
        >
          Find my kind of adventure <ArrowUpRight size={18} />
        </button>
      </div>
    </section>
  );
}
export function CelebrationWorld({
  enquire,
}: {
  enquire: (s: string) => void;
}) {
  return (
    <section className="motion-celebration">
      <div className="motion-celebration-copy">
        <span className="motion-section-index">03 — COME TOGETHER</span>
        <h2>
          For the moments
          <br />
          that <em>move you.</em>
        </h2>
        <p>
          A place, a feeling, your favourite people. Let’s turn the little
          details into something unforgettable.
        </p>
        <button
          className="text-link"
          onClick={() => enquire("A thoughtfully planned celebration")}
        >
          Dream up a celebration <ArrowUpRight size={18} />
        </button>
      </div>
      <ImmersiveScene kind="celebration" />
    </section>
  );
}
