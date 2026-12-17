/**
 * Company details for the privacy notice, terms and footer. Kept apart from lib/env.ts so these
 * static pages build without database or API settings. Placeholders show until the values are set.
 */
const val = (key: string, fallback: string) => {
  const v = process.env[key]?.trim();
  return v ? v : fallback;
};

export function company() {
  return {
    BRAND_NAME: val("BRAND_NAME", "AskedFor"),
    COMPANY_NAME: val("COMPANY_NAME", "[COMPANY NAME LTD]"),
    COMPANY_NUMBER: val("COMPANY_NUMBER", "[COMPANY NUMBER]"),
    COMPANY_ADDRESS: val("COMPANY_ADDRESS", "[REGISTERED ADDRESS]"),
    ICO_REGISTRATION: val("ICO_REGISTRATION", "[ICO REGISTRATION NUMBER]"),
    // Placeholder Michael chose on 17 Dec 2026; askedfor.uk and its mailbox are not set up yet.
    CONTACT_EMAIL: val("CONTACT_EMAIL", "info@askedfor.uk"),
  };
}
