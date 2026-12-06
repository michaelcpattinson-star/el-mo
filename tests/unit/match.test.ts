import { describe, expect, it } from "vitest";
import { coreTokens, hostOf, isSameBusiness, jaroWinkler, normalise } from "@/lib/analysis/match";

const smile = { name: "Smile Dental", town: "Harrogate", website: "https://www.smiledentalharrogate.co.uk" };

describe("normalise and coreTokens", () => {
  it("lowercases, strips punctuation and expands ampersands", () => {
    expect(normalise("St. John's Dental & Aesthetics Ltd")).toBe("st johns dental and aesthetics ltd");
  });
  it("drops generic words and the town", () => {
    expect(coreTokens("Parkside Dental Care Harrogate", "Harrogate")).toEqual(["parkside"]);
  });
  it("keeps brand-like words when the name is all generic", () => {
    expect(coreTokens("Smile Dental", "Harrogate")).toEqual(["smile"]);
  });
});

describe("hostOf", () => {
  it("handles bare domains and www", () => {
    expect(hostOf("www.example.co.uk/page")).toBe("example.co.uk");
    expect(hostOf("not a url at all")).toBeNull();
    expect(hostOf(null)).toBeNull();
  });
});

describe("jaroWinkler", () => {
  it("scores identical strings as 1 and unrelated as low", () => {
    expect(jaroWinkler("parkside", "parkside")).toBe(1);
    expect(jaroWinkler("parkside", "oakwood")).toBeLessThan(0.7);
  });
  it("tolerates small typos", () => {
    expect(jaroWinkler("parkside", "parksdie")).toBeGreaterThan(0.92);
  });
});

describe("isSameBusiness", () => {
  it("matches a longer variant of a generic name", () => {
    expect(isSameBusiness({ name: "Smile Dental Care Harrogate" }, smile)).toBe(true);
  });
  it("does not match a different business sharing a generic word", () => {
    expect(isSameBusiness({ name: "Smile Skin Clinic" }, smile)).toBe(false);
    expect(isSameBusiness({ name: "Harbour Dental" }, smile)).toBe(false);
  });
  it("matches on website domain even when the name differs", () => {
    expect(isSameBusiness({ name: "SDH", url: "https://smiledentalharrogate.co.uk/implants" }, smile)).toBe(true);
  });
  it("matches typos in distinctive names", () => {
    const known = { name: "Parkside Dental Practice", town: "Leeds" };
    expect(isSameBusiness({ name: "Parksdie Dental" }, known)).toBe(true);
  });
  it("refuses fuzzy matches on very short cores", () => {
    const known = { name: "AB Dental", town: "Leeds" };
    expect(isSameBusiness({ name: "AC Dental" }, known)).toBe(false);
    expect(isSameBusiness({ name: "AB Dental Care" }, known)).toBe(true);
  });
});
