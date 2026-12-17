import "server-only";
import { z } from "zod";

/** A business candidate from Google Places, shown on the "Is this you?" step. */
export interface PlaceCandidate {
  placeId: string;
  name: string;
  address: string;
  town: string;
  postcode: string | null;
  website: string | null;
  phone: string | null;
  rating: number | null;
  reviewCount: number | null;
  lat: number | null;
  lng: number | null;
}

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.addressComponents",
  "places.websiteUri",
  "places.nationalPhoneNumber",
  "places.rating",
  "places.userRatingCount",
  "places.location",
].join(",");

const PlacesResponse = z.object({
  places: z
    .array(
      z.object({
        id: z.string(),
        displayName: z.object({ text: z.string() }).optional(),
        formattedAddress: z.string().optional(),
        addressComponents: z.array(z.object({ longText: z.string(), types: z.array(z.string()) })).optional(),
        websiteUri: z.string().optional(),
        nationalPhoneNumber: z.string().optional(),
        rating: z.number().optional(),
        userRatingCount: z.number().optional(),
        location: z.object({ latitude: z.number(), longitude: z.number() }).optional(),
      }),
    )
    .optional(),
});

export function parsePlaces(json: unknown, fallbackTown: string): PlaceCandidate[] {
  const parsed = PlacesResponse.parse(json);
  return (parsed.places ?? []).map((p) => {
    const comp = (type: string) => p.addressComponents?.find((c) => c.types.includes(type))?.longText ?? null;
    return {
      placeId: p.id,
      name: p.displayName?.text ?? "Unknown",
      address: p.formattedAddress ?? "",
      town: comp("postal_town") ?? comp("locality") ?? fallbackTown,
      postcode: comp("postal_code"),
      website: p.websiteUri ?? null,
      phone: p.nationalPhoneNumber ?? null,
      rating: p.rating ?? null,
      reviewCount: p.userRatingCount ?? null,
      lat: p.location?.latitude ?? null,
      lng: p.location?.longitude ?? null,
    };
  });
}

/** Google's daily quota for business search is used up (it resets at midnight Pacific, 8am UK). */
export class PlacesQuotaError extends Error {
  constructor() {
    super("Places daily quota reached");
    this.name = "PlacesQuotaError";
  }
}

/** Google Places API (New) Text Search, restricted to the UK. */
export async function searchPlaces(apiKey: string, name: string, town: string): Promise<PlaceCandidate[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": FIELD_MASK },
    body: JSON.stringify({ textQuery: `${name}, ${town}`, regionCode: "GB", maxResultCount: 5 }),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 429) throw new PlacesQuotaError();
  if (!res.ok) throw new Error(`Places search failed: HTTP ${res.status}`);
  return parsePlaces(await res.json(), town);
}

/** Stand-in used in mock mode or when no Places key is set. */
export function mockPlaces(name: string, town: string): PlaceCandidate[] {
  const slug = `${name}-${town}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return [
    {
      placeId: `mock-${slug}`,
      name,
      address: `1 High Street, ${town}`,
      town,
      postcode: null,
      website: null,
      phone: null,
      rating: 4.7,
      reviewCount: 83,
      lat: null,
      lng: null,
    },
  ];
}
