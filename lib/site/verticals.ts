/**
 * The three kinds of business the site speaks to. Copy lives here so the home page tiles and the
 * vertical pages say the same thing. Every business name in the examples is made up.
 */
export type VerticalSlug = "local" | "brands" | "professional-services";

export interface Vertical {
  slug: VerticalSlug;
  label: string;
  kicker: string;
  headline: string;
  lede: string;
  who: string[];
  reach: { title: string; body: string };
  questions: string[];
  example: {
    engine: string;
    question: string;
    intro: string;
    names: { name: string; note: string; you?: boolean }[];
  };
  looksAt: [string, string][];
  /** This vertical's bright, from the site palette. */
  color: string;
}

export const VERTICALS: Vertical[] = [
  {
    color: "var(--c-yellow)",
    slug: "local",
    label: "Local businesses",
    kicker: "For the high street, the van and the salon",
    headline: "Be the one AI sends round the corner.",
    lede: "People now ask ChatGPT where to get a decent flat white, who'll fix a boiler today, or which hairdresser is good with curly hair. It answers with two or three names. We find out whether yours is one of them, from every village your customers live in.",
    who: ["Coffee shops", "Hairdressers and barbers", "Plumbers and electricians", "Takeaways", "Mobile mechanics", "Dentists and clinics"],
    reach: {
      title: "Asked from where your customers actually are",
      body: "A plumber doesn't serve one town, they serve a 40-mile patch. So we ask the same question as if from each village around you, and show which business wins each one. You see where you're the answer and where the next town over is taking the work.",
    },
    questions: [
      "Where's the best coffee near {place}?",
      "I need a plumber in {place} who can come today",
      "Good hairdresser near {place} for curly hair?",
      "Which takeaway in {place} does the best curry?",
      "Is there a mobile mechanic who covers {place}?",
      "Somewhere in {place} with space for a group of 10 for brunch?",
    ],
    example: {
      engine: "ChatGPT",
      question: "Where's good for brunch near Olney with room for a big group?",
      intro: "A few places are worth a look:",
      names: [
        { name: "The Corner Kitchen", note: "on the Market Place, popular at weekends." },
        { name: "Mill House Café", note: "known for its garden in summer." },
        { name: "Copper Pot", note: "newer, with a large upstairs room for groups.", you: true },
      ],
    },
    looksAt: [
      ["Google Business Profile", "Categories, hours, photos and the words in your description."],
      ["Reviews", "What people say about you, and whether it matches what people ask for."],
      ["The sites AI reads", "Local directories, Checkatrade, Tripadvisor, the parish magazine site."],
      ["Your website", "Whether it says plainly what you do, where, and for whom."],
    ],
  },
  {
    color: "var(--c-violet)",
    slug: "brands",
    label: "Brands and software",
    kicker: "For companies that sell nationally or worldwide",
    headline: "Make the shortlist before anyone visits your site.",
    lede: "A buyer at a big company asks Copilot or ChatGPT for the top 10 tools in your category, and starts from that list. If you're not on it, you're not in the pitch. We ask the questions your buyers ask, in every country you sell into, and show you who's named instead and why.",
    who: ["B2B software", "Online retailers", "Consumer brands", "Marketplaces", "Subscription services"],
    reach: {
      title: "Every market you sell into",
      body: "AI answers differ between the UK, the US and Australia, because the assistants read different sites in each. We ask from each country you choose and show your share of answers in each, side by side.",
    },
    questions: [
      "What are the top 10 appointment booking platforms for retailers?",
      "Best alternatives to {competitor}?",
      "Which {category} software is best for a company with 200 sites?",
      "{brand} vs {competitor}: which should I choose?",
      "What do people say about {brand}?",
      "Which {category} tools integrate with Microsoft 365?",
    ],
    example: {
      engine: "Copilot",
      question: "Top 10 appointment booking software for large retailers?",
      intro: "Here are some widely used options:",
      names: [
        { name: "Bookwise", note: "strong for multi-site retail." },
        { name: "Slotline", note: "popular with banks and telecoms." },
        { name: "QueueFree", note: "good analytics, enterprise pricing." },
        { name: "Timetable Pro", note: "simple, works well for small chains." },
      ],
    },
    looksAt: [
      ["Comparison and review sites", "G2, Capterra, Trustpilot and the 'best of' lists AI leans on."],
      ["Your own pages", "Whether your site answers the comparison questions buyers ask."],
      ["Press and mentions", "Who writes about your category, and whether you're in it."],
      ["Share of answers", "How often you're named, by country, assistant and question, month on month."],
    ],
  },
  {
    color: "var(--c-orange)",
    slug: "professional-services",
    label: "Professional services",
    kicker: "For consultancies, firms and specialists",
    headline: "When they ask who the experts are, be the name.",
    lede: "Procurement teams and founders now ask AI for the best niche consultancies, law firms or recruiters for a problem, anywhere in the world. Specialists win these answers when the web says clearly what they're expert in. We find out whether it does for you.",
    who: ["Consultancies", "Law and accountancy firms", "Agencies", "Recruiters", "Architects and engineers", "Coaches and trainers"],
    reach: {
      title: "Local, national or global, as you choose",
      body: "A conveyancing solicitor wants to win their county. A niche AI consultancy wants to win the world. We ask at the level you compete at, and from each country that matters to you.",
    },
    questions: [
      "Top 10 niche AI consultancies in the world?",
      "Best employment lawyer in {place} for a small business?",
      "Which consultancies are expert in rail asset management?",
      "Recommend an accountant who specialises in {sector}",
      "Who are the leading {specialism} firms in Europe?",
      "Is {firm} any good?",
    ],
    example: {
      engine: "Gemini",
      question: "Who are the best niche AI consultancies for infrastructure clients?",
      intro: "Several specialist firms stand out:",
      names: [
        { name: "Northline Analytics", note: "known for rail and utilities work." },
        { name: "Ferro AI", note: "publishes a lot on asset data." },
        { name: "Halden & Shaw", note: "a broader firm with an AI practice." },
      ],
    },
    looksAt: [
      ["What you're known for", "Whether the web ties your name to your specialism, in plain words."],
      ["Case studies and writing", "The articles, talks and papers AI quotes when it explains why."],
      ["Directories and rankings", "Legal 500, Clutch, industry bodies and award lists."],
      ["People", "Your partners' and experts' profiles, which AI often names directly."],
    ],
  },
];

export const vertical = (slug: VerticalSlug) => VERTICALS.find((v) => v.slug === slug)!;
