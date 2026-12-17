import { company } from "@/lib/company";

/**
 * What a visitor sees when a spending cap stops their check (free checks per visitor, the daily
 * budget, question drafts). In Michael's own words, with his email when it is set.
 */
export function capMessage(): { error: string; contactEmail: string | null } {
  const email = company().CONTACT_EMAIL;
  const contactEmail = email.startsWith("[") ? null : email;
  return {
    error: contactEmail
      ? `I've set a cap on this. If you're keen, email me at ${contactEmail}.`
      : "I've set a cap on this. If you're keen, try again tomorrow.",
    contactEmail,
  };
}
