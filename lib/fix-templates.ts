/** Fix templates Michael picks from when logging work for a client (dental and aesthetics). */
export const FIX_TEMPLATES = [
  { key: "gbp_complete", title: "Completed Google Business Profile (hours, services, photos, description)" },
  { key: "gbp_posts", title: "Published Google Business Profile posts" },
  { key: "review_campaign", title: "Started review request campaign" },
  { key: "review_replies", title: "Replied to all Google reviews" },
  { key: "schema_local", title: "Added Dentist / MedicalClinic schema markup" },
  { key: "faq_page", title: "Published FAQ page with FAQ schema" },
  { key: "treatment_pages", title: "Wrote or improved treatment pages" },
  { key: "nap_directories", title: "Fixed name, address and phone on UK directories" },
  { key: "pr_mention", title: "Secured a local news or third-party mention" },
  { key: "meta_titles", title: "Rewrote page titles and descriptions" },
  { key: "other", title: "Other" },
] as const;

export type FixTemplateKey = (typeof FIX_TEMPLATES)[number]["key"];
