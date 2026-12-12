import ImmersiveScene from "../../components/immersive-scene";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { operationsRpc } from "../../../lib/admin-server";
import { fallbackCatalogue, type CataloguePackage } from "../../public-content";
import "../../journal/[slug]/story.css";
async function getPackage(slug: string): Promise<CataloguePackage | undefined> {
  try {
    const d = await operationsRpc("leo_catalogue", {});
    return (d.packages as CataloguePackage[]).find((p) => p.slug === slug);
  } catch {
    return fallbackCatalogue.find((p) => p.slug === slug);
  }
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const p = await getPackage((await params).slug);
  return {
    title: p ? `${p.title} — Leo Journeys` : "Journey not found",
    description: p?.description.slice(0, 160),
  };
}
export default async function JourneyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await getPackage((await params).slug);
  if (!p) notFound();
  return (
    <div className="story-page journey-detail motion-story-page">
      <header>
        <a href="/" className="story-brand">
          leo<span>EVENTS & TOURS</span>
        </a>
        <a href="/#journeys">← Explore journeys</a>
        <a href={`/portal`}>My journeys ↗</a>
      </header>
      <main>
        <div className="story-heading">
          <span>
            {p.region.toUpperCase()} / {p.tag}
          </span>
          <h1>{p.title}</h1>
          <p>
            {p.duration_days} days · {p.group_style}
          </p>
          <small>
            Starting from{" "}
            {new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency: p.currency,
              maximumFractionDigits: 0,
            }).format(Number(p.price_minor) / 100)}{" "}
            per person · subject to a confirmed quote
          </small>
        </div>
        {p.image_url && (
          <div className="story-image">
            <img src={p.image_url} alt={`${p.region} landscape`} />
          </div>
        )}
        <section className="story-world-interlude">
          <div>
            <span>TAKE A CLOSER LOOK</span>
            <h2>
              A little world.
              <br />
              <em>A bigger possibility.</em>
            </h2>
            <p>
              An original Leo landscape to explore while we shape your own
              journey.
            </p>
          </div>
          <ImmersiveScene
            kind={
              p.region === "International" || p.region === "South India"
                ? "archipelago"
                : "explorer"
            }
          />
        </section>
        <article>
          <span className="eyebrow rust">
            MAKE ROOM FOR SOMETHING MEMORABLE
          </span>
          {p.description.split("\n\n").map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
          <aside>
            <span>YOUR DATES. YOUR PEOPLE. YOUR PACE.</span>
            <h2>Let’s shape the details together.</h2>
            <p>
              Share your preferred dates, group size and requirements. The team
              will confirm availability, itinerary, accommodation, inclusions,
              payment schedule and cancellation terms before you accept.
            </p>
            <a href={`/?plan=${encodeURIComponent(p.title)}`}>
              Request my itinerary & quote ↗
            </a>
          </aside>
          <h2 style={{ marginTop: 45 }}>Before you book</h2>
          <p>
            Sending an enquiry does not reserve capacity or create a paid
            booking. The accepted written quote is the source of your confirmed
            scope. For any adventure activity, ask the team to confirm
            participation requirements and arrangements for your dated
            departure.
          </p>
        </article>
      </main>
      <footer>
        <span>Leo Events & Tours · India & beyond</span>
        <a href="/#journeys">Find your next story ↗</a>
      </footer>
    </div>
  );
}
