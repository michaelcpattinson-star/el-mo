/**
 * Ready-made fix content for dental and aesthetics clinics (F7). Filled in with the clinic's details;
 * anything we can't know is left as a [BRACKETED] placeholder for the admin to complete.
 */
export type ClinicType = "dental" | "aesthetics";

export interface ClinicDetails {
  name: string;
  town: string;
  address: string | null;
  postcode: string | null;
  website: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
}

export interface LibraryItem {
  key: string;
  /** Matches a FIX_TEMPLATES key so the admin can log it once used. */
  fixKey: string;
  title: string;
  where: string;
  format: "html" | "text" | "json";
  content: string;
  notes?: string;
}

const placeholder = (v: string | null | undefined, label: string) => (v && v.trim() ? v.trim() : `[${label}]`);
const websiteUrl = (w: string | null) => (w ? (/^https?:\/\//.test(w) ? w : `https://${w}`) : null);

const FAQS: Record<ClinicType, (c: ClinicDetails) => { q: string; a: string }[]> = {
  dental: (c) => [
    { q: `Are you taking on new patients in ${c.town}?`, a: `Yes. ${c.name} welcomes new private patients from ${c.town} and nearby. Call us or book online to arrange your first check-up.` },
    { q: "How much does a check-up cost?", a: "A new patient examination costs [PRICE], including a full assessment and a written treatment plan. We explain every cost before treatment starts." },
    { q: "Do you offer Invisalign or clear aligners?", a: "[YES/NO]. [Dr NAME] provides clear aligner treatment, starting with a consultation and 3D scan. Treatment typically takes [X] months." },
    { q: "How much do dental implants cost?", a: "Single implants start from [PRICE]. The exact cost depends on your consultation and any bone grafting needed. We offer [FINANCE OPTIONS]." },
    { q: "Do you see emergency patients?", a: `Yes. We keep same-day emergency appointments for pain, swelling and broken teeth. Call ${placeholder(c.phone, "PHONE")} as early as you can.` },
    { q: "Do you offer payment plans or finance?", a: "[YES/NO]. [Describe the plan, for example a monthly membership from £X or 0% finance over 12 months, subject to status.]" },
    { q: "Are you nervous-patient friendly?", a: "Yes. Tell us when you book and we'll allow extra time. [Sedation options, if offered.]" },
    { q: "Where are you and is there parking?", a: `We're at ${placeholder(c.address, "ADDRESS")}. [PARKING AND TRANSPORT DETAILS].` },
  ],
  aesthetics: (c) => [
    { q: `Who carries out treatments at ${c.name}?`, a: "All injectable treatments are carried out by [NAME], a [doctor / dentist / nurse prescriber] registered with the [GMC / GDC / NMC] (registration number [NUMBER])." },
    { q: "How much does anti-wrinkle treatment cost?", a: "Treatment starts from [PRICE] for one area and [PRICE] for three areas, including a review appointment at two weeks." },
    { q: "How much do dermal fillers cost?", a: "Lip filler starts from [PRICE]. Cheek and jawline treatments are priced after a face-to-face consultation." },
    { q: "Do I need a consultation first?", a: "Yes. Every new patient has a face-to-face consultation to check suitability and medical history. Prescription-only medicines are only prescribed after this." },
    { q: "How long do results last?", a: "Anti-wrinkle results usually last 3 to 4 months. Fillers usually last 6 to 18 months depending on the product and area." },
    { q: "Is there any downtime?", a: "Most patients go back to normal activities the same day. Some redness, swelling or bruising for a few days is common." },
    { q: "What aftercare do you provide?", a: "Every treatment includes written aftercare and a review appointment. You can contact us directly if you have any concerns." },
    { q: `Where is the clinic in ${c.town}?`, a: `We're at ${placeholder(c.address, "ADDRESS")}. [PARKING AND TRANSPORT DETAILS].` },
  ],
};

function schemaJson(type: ClinicType, c: ClinicDetails): string {
  const url = websiteUrl(c.website);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": type === "dental" ? "Dentist" : "MedicalClinic",
    name: c.name,
    url: url ?? "[WEBSITE]",
    telephone: placeholder(c.phone, "PHONE"),
    address: {
      "@type": "PostalAddress",
      streetAddress: placeholder(c.address, "STREET ADDRESS"),
      addressLocality: c.town,
      postalCode: placeholder(c.postcode, "POSTCODE"),
      addressCountry: "GB",
    },
    ...(c.lat != null && c.lng != null ? { geo: { "@type": "GeoCoordinates", latitude: c.lat, longitude: c.lng } } : {}),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "[09:00]", closes: "[17:30]" }],
    priceRange: "££",
    areaServed: c.town,
    sameAs: ["[GOOGLE BUSINESS PROFILE URL]", "[FACEBOOK OR INSTAGRAM URL]"],
    ...(type === "aesthetics" ? { medicalSpecialty: "Dermatology" } : {}),
  };
  return JSON.stringify(data, null, 2);
}

export function buildLibrary(type: ClinicType, c: ClinicDetails): LibraryItem[] {
  const faqs = FAQS[type](c);
  const faqSchema = JSON.stringify(
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    null,
    2,
  );
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const faqHtml = [`<h1>Frequently asked questions | ${esc(c.name)}, ${esc(c.town)}</h1>`, ...faqs.map((f) => `<h2>${esc(f.q)}</h2>\n<p>${esc(f.a)}</p>`)].join("\n\n");
  const treatment = type === "dental" ? "check-up or treatment" : "treatment";
  const reviewLink = "[GOOGLE REVIEW LINK]";

  return [
    {
      key: "schema",
      fixKey: "schema_local",
      title: type === "dental" ? "Dentist schema markup" : "MedicalClinic schema markup",
      where: "Paste into the <head> of the home and contact pages, inside <script type=\"application/ld+json\">. Check it with Google's Rich Results Test.",
      format: "json",
      content: schemaJson(type, c),
      notes: "Fill in every [BRACKETED] value. The opening hours must match the Google Business Profile exactly.",
    },
    {
      key: "faq",
      fixKey: "faq_page",
      title: "FAQ page",
      where: "Publish as /faq and link it from the main menu. Answer in plain sentences: AI assistants quote these directly.",
      format: "html",
      content: faqHtml,
      notes: "Replace every [BRACKETED] value with real prices and names. Vague answers don't get quoted.",
    },
    {
      key: "faq-schema",
      fixKey: "faq_page",
      title: "FAQ schema for that page",
      where: "Add to the FAQ page inside <script type=\"application/ld+json\">, after editing the answers so they match the page word for word.",
      format: "json",
      content: faqSchema,
    },
    {
      key: "review-email",
      fixKey: "review_campaign",
      title: "Review request email",
      where: "Send from the clinic's own email or practice software 1 to 3 days after a visit.",
      format: "text",
      content: `Subject: How was your visit to ${c.name}?

Hi [FIRST NAME],

Thank you for coming to see us for your ${treatment}. We hope everything went well.

If you have a minute, would you leave us a Google review? It helps other people in ${c.town} find a clinic they can trust, and it means a lot to our team.

${reviewLink}

If anything wasn't right, please reply to this email and we'll put it right.

Thank you,
[NAME]
${c.name}`,
      notes: "Never offer discounts or gifts for reviews: Google removes them and the ASA treats it as misleading. Ask every patient, not just happy ones.",
    },
    {
      key: "review-sms",
      fixKey: "review_campaign",
      title: "Review request text message",
      where: "Send 1 day after the visit. Keep it under 160 characters with the short review link.",
      format: "text",
      content: `Hi [FIRST NAME], thanks for visiting ${c.name}. Would you leave us a quick Google review? ${reviewLink}`,
    },
    {
      key: "gbp-description",
      fixKey: "gbp_complete",
      title: "Google Business Profile description",
      where: "Google Business Profile > Edit profile > Description (750 characters max).",
      format: "text",
      content:
        type === "dental"
          ? `${c.name} is an independent private dental practice in ${c.town}, welcoming new patients. We offer check-ups, hygiene, white fillings, crowns, [INVISALIGN], [DENTAL IMPLANTS] and teeth whitening, with same-day emergency appointments. Our team, led by [DR NAME], takes time to explain every option and cost before treatment. Nervous patients are very welcome. [MEMBERSHIP OR FINANCE DETAILS].`
          : `${c.name} is a [doctor / nurse]-led aesthetics clinic in ${c.town}. We offer anti-wrinkle injections, dermal fillers, skin boosters and [OTHER TREATMENTS], always after a face-to-face consultation. Treatments are carried out by [NAME], a registered [doctor / dentist / nurse prescriber], with a two-week review included. We focus on natural-looking results and clear, upfront prices.`,
      notes: "Mention the town and the treatments people search for. No phone numbers or links: Google rejects them here.",
    },
  ];
}
