import ImmersiveScene from "../../components/immersive-scene";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { fieldNotes, type Story } from "../../public-content";
import { operationsRpc } from "../../../lib/admin-server";
import "./story.css";
async function storyFor(slug: string): Promise<Story | undefined> {
  try {
    const d = await operationsRpc("leo_public_content", {});
    const published = d.stories as Story[];
    const found = published.find((s) => s.slug === slug);
    if (found) return found;
  } catch {}
  return fieldNotes.find((s) => s.slug === slug);
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const s = await storyFor((await params).slug);
  return {
    title: s ? `${s.title} — Leo Field Notes` : "Story not found",
    description: s?.summary,
  };
}
export default async function StoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const story = await storyFor((await params).slug);
  if (!story) notFound();
  return (
    <div className="story-page motion-story-page">
      <header>
        <a href="/" className="story-brand">
          leo<span>EVENTS & TOURS</span>
        </a>
        <a href="/#journal">← All field notes</a>
        <a href="/#journeys">Find your next journey ↗</a>
      </header>
      <main>
        <div className="story-heading">
          <span>FIELD NOTES / {story.category || "THE LEO JOURNAL"}</span>
          <h1>{story.title}</h1>
          <p>{story.summary}</p>
          <small>
            Leo editorial team ·{" "}
            {Math.max(1, Math.ceil(story.body.split(/\s+/).length / 180))} min
            read
          </small>
        </div>
        <div className="story-image">
          <img src={story.image || fieldNotes[0].image} alt={story.title} />
        </div>
        <article>
          {story.body.split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <div className="story-mini-world">
            <ImmersiveScene
              kind={
                story.slug.includes("celebration")
                  ? "celebration"
                  : "archipelago"
              }
            />
          </div>
          <aside>
            <span>YOUR NEXT CHAPTER</span>
            <h2>Make it your kind of journey.</h2>
            <p>
              Tell us where you want to go. We’ll help with the thoughtful
              details.
            </p>
            <a href="/#journeys">Explore journeys ↗</a>
          </aside>
        </article>
      </main>
      <footer>
        <span>© {new Date().getFullYear()} Leo Events & Tours</span>
        <a href="/">Back to Leo ↗</a>
      </footer>
    </div>
  );
}
