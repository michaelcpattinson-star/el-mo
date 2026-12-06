import { describe, expect, it } from "vitest";
import { buildLibrary, type ClinicDetails } from "@/lib/fix-library";

const clinic: ClinicDetails = { name: "Smile & Co", town: "Harrogate", address: "1 High St", postcode: "HG1 1AA", website: "smileandco.co.uk", phone: "01423 000000", lat: 54, lng: -1.5 };

describe("fix library", () => {
  it("fills in dental schema with the clinic's details", () => {
    const schema = JSON.parse(buildLibrary("dental", clinic).find((i) => i.key === "schema")!.content);
    expect(schema["@type"]).toBe("Dentist");
    expect(schema.url).toBe("https://smileandco.co.uk");
    expect(schema.address.postalCode).toBe("HG1 1AA");
    expect(schema.geo.latitude).toBe(54);
  });

  it("uses placeholders for missing details and MedicalClinic for aesthetics", () => {
    const items = buildLibrary("aesthetics", { ...clinic, website: null, phone: null, lat: null, lng: null });
    const schema = JSON.parse(items.find((i) => i.key === "schema")!.content);
    expect(schema["@type"]).toBe("MedicalClinic");
    expect(schema.url).toBe("[WEBSITE]");
    expect(schema.telephone).toBe("[PHONE]");
    expect(schema.geo).toBeUndefined();
  });

  it("keeps FAQ page and FAQ schema in step, and escapes HTML", () => {
    const items = buildLibrary("dental", clinic);
    const html = items.find((i) => i.key === "faq")!.content;
    const faq = JSON.parse(items.find((i) => i.key === "faq-schema")!.content);
    expect(html).toContain("Smile &amp; Co");
    expect(faq.mainEntity.length).toBe((html.match(/<h2>/g) ?? []).length);
    expect(faq.mainEntity[0].name).toContain("Harrogate");
  });

  it("keeps the GBP description under Google's 750 character limit and the SMS short", () => {
    for (const type of ["dental", "aesthetics"] as const) {
      const items = buildLibrary(type, clinic);
      expect(items.find((i) => i.key === "gbp-description")!.content.length).toBeLessThanOrEqual(750);
      expect(items.find((i) => i.key === "review-sms")!.content.length).toBeLessThanOrEqual(160);
    }
  });
});
