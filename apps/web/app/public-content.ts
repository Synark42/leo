export type Story = {
  slug: string;
  title: string;
  summary: string;
  body: string;
  category?: string;
  image?: string;
};
export const fieldNotes: Story[] = [
  {
    slug: "a-slower-way-through-kerala",
    title: "A slower way through Kerala",
    category: "SLOW TRAVEL",
    summary:
      "Leave a little room in the itinerary. The most memorable moments rarely arrive on schedule.",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=85",
    body: "Start with the pace, rather than a list of places. A few nights in one setting can leave more space for conversation, a walk, or simply watching the water than a different hotel every evening.\n\nThink about what you want your days to feel like. A quieter backwater stay, a hill-country walk and time by the coast create very different rhythms. Ask the team to explain transfer times before combining them.\n\nBefore you commit, request a written itinerary with accommodation, transport, meal inclusions and cancellation terms. Leave space for weather changes and choose activities that suit everyone travelling.\n\nThis is an editorial planning guide. Accommodation, activities and availability are confirmed in your individual quote.",
  },
  {
    slug: "your-first-mountain-road-trip",
    title: "Before the mountains call",
    category: "ADVENTURE NOTES",
    summary:
      "A thoughtful mountain journey starts long before the first bend in the road.",
    image:
      "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1000&q=85",
    body: "Start by sharing your experience and expectations with your trip coordinator. A mountain road journey needs realistic distances, rest days and an itinerary that can adapt to changing conditions.\n\nAsk what is included: the vehicle, fuel, luggage arrangements, guide support, permits and recovery assistance can vary. If riding, confirm the required licence, insurance and protective equipment before booking.\n\nPack in layers and keep essentials accessible. Check the latest route and weather information with the team before departure. Tell the coordinator about any needs that affect your participation so suitable professional advice and arrangements can be discussed.\n\nRoute access and conditions can change. The final itinerary and participation requirements will be confirmed for the dated departure.",
  },
  {
    slug: "a-celebration-that-feels-like-you",
    title: "A celebration that feels like you",
    category: "GATHER WELL",
    summary:
      "Start with the feeling. Build the guest list, setting and little details around it.",
    image:
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=85",
    body: "Before choosing a venue, decide what you want your guests to remember. An intimate gathering, an energetic celebration and a quiet team retreat each need a different setting and schedule.\n\nAgree the guest count, budget range, dates and decision makers early. A written scope helps everyone understand what is included and where an additional approval will be needed.\n\nThink through the practical experience: arrival, accessibility, meals, weather alternatives, transport and the way the evening ends. These details often matter as much as the decoration.\n\nLeo can help shape a proposal around your priorities. Suppliers, pricing, cancellation terms and availability are confirmed in the approved event scope.",
  },
];
export type PublicContent = {
  packages?: CataloguePackage[];
  stories: Story[];
  banner: null | { title: string; destination: string };
  reviews: {
    id: string;
    display_name: string;
    rating: number;
    body: string;
    created_at: string;
  }[];
};

export type CataloguePackage = {
  id: string;
  slug: string;
  title: string;
  region: string;
  tag: string;
  duration_days: number;
  price_minor: number;
  currency: string;
  group_style: string;
  description: string;
  image_url: string;
  state: string;
  revision: number;
};

// Safe, non-bookable examples used while the public catalogue is loading or
// temporarily unavailable. Live availability and pricing always come from
// the connected workspace and the accepted quote remains authoritative.
export const fallbackCatalogue: CataloguePackage[] = [
  {
    id: "fallback-spiti",
    slug: "spiti",
    title: "Spiti, the road less taken",
    region: "North India",
    tag: "BULLET EXPEDITION",
    duration_days: 8,
    price_minor: 2890000,
    currency: "INR",
    group_style: "12 explorers",
    description:
      "A sample mountain road journey shaped around open landscapes and time together. Route, accommodation, riding requirements and inclusions will be confirmed in your dated quote. Website prices are illustrative starting estimates.",
    image_url:
      "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=85",
    state: "published",
    revision: 1,
  },
  {
    id: "fallback-kerala",
    slug: "kerala",
    title: "A little slower in Kerala",
    region: "South India",
    tag: "NATURE & SLOW LIVING",
    duration_days: 5,
    price_minor: 1890000,
    currency: "INR",
    group_style: "Private journey",
    description:
      "A sample private journey through Kerala at a gentler pace. Share your preferred balance of backwaters, hills and coast; the team will prepare a detailed proposal. Accommodation and transport are confirmed only in your quote.",
    image_url:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=85",
    state: "published",
    revision: 1,
  },
  {
    id: "fallback-meghalaya",
    slug: "meghalaya",
    title: "Find your wild in Meghalaya",
    region: "North East India",
    tag: "OFFBEAT ADVENTURE",
    duration_days: 6,
    price_minor: 2490000,
    currency: "INR",
    group_style: "10 explorers",
    description:
      "A sample adventure designed around a quieter connection with the landscape. Tell us your dates, walking experience and group preferences. Routes, access, activity suitability and inclusions require confirmation before booking.",
    image_url:
      "https://images.unsplash.com/photo-1518002054494-3a6f94352e9d?auto=format&fit=crop&w=1000&q=85",
    state: "published",
    revision: 1,
  },
  {
    id: "fallback-bali",
    slug: "bali",
    title: "Bali, beyond the postcard",
    region: "International",
    tag: "ISLAND ESCAPE",
    duration_days: 6,
    price_minor: 4290000,
    currency: "INR",
    group_style: "Private journey",
    description:
      "A sample island escape with room for your own pace. Flights, entry requirements and other inclusions are subject to the approved individual quote.",
    image_url:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=85",
    state: "published",
    revision: 1,
  },
];
