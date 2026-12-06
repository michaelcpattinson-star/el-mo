import "server-only";
import { z } from "zod";
import type { ProfileData } from "./types";

const Details = z.object({
  rating: z.number().optional(),
  userRatingCount: z.number().optional(),
  websiteUri: z.string().optional(),
  primaryType: z.string().optional(),
  regularOpeningHours: z.object({}).passthrough().optional(),
  photos: z.array(z.object({}).passthrough()).optional(),
  reviews: z.array(z.object({ publishTime: z.string().optional() })).optional(),
});

const FIELDS = "rating,userRatingCount,websiteUri,primaryType,regularOpeningHours,photos,reviews";
const DAY = 24 * 60 * 60 * 1000;

export function parseProfile(json: unknown, now: Date): ProfileData {
  const d = Details.parse(json);
  const reviews = d.reviews ?? [];
  const inLast90Days = reviews.filter((r) => r.publishTime && now.getTime() - Date.parse(r.publishTime) <= 90 * DAY).length;
  return {
    rating: d.rating ?? null,
    reviewCount: d.userRatingCount ?? null,
    recentReviews: reviews.length ? { inLast90Days, sampled: reviews.length } : null,
    hasHours: Boolean(d.regularOpeningHours),
    photoCount: d.photos?.length ?? 0,
    primaryType: d.primaryType ?? null,
    website: d.websiteUri ?? null,
  };
}

/** Google Places (New) Place Details. Returns null when the place can't be loaded. */
export async function fetchProfile(apiKey: string, placeId: string, now = new Date()): Promise<ProfileData | null> {
  if (placeId.startsWith("manual-") || placeId.startsWith("mock-")) return null;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: { "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": FIELDS },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    return parseProfile(await res.json(), now);
  } catch {
    return null;
  }
}
