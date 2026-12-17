import { z } from "zod";
import { env } from "@/lib/env";
import { serviceDb } from "@/lib/db/service";
import { underLimit } from "@/lib/db/rate-limit";
import { capMessage } from "@/lib/checks/cap";
import { mockPlaces, PlacesQuotaError, searchPlaces } from "@/lib/places";
import { clientIp, hashIp } from "@/lib/request";

const Body = z.object({ name: z.string().trim().min(2).max(120), town: z.string().trim().min(2).max(80) });

/** "Is this you?" lookup. */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please enter your business name and town." }, { status: 400 });
  const { name, town } = parsed.data;
  const e = env();
  const usingGoogle = !e.MOCK_ENGINES && Boolean(e.GOOGLE_PLACES_API_KEY);
  if (usingGoogle) {
    const ipHash = hashIp(clientIp(request.headers), e.IP_HASH_SALT);
    if (!(await underLimit(serviceDb(), ipHash, "places", e.PLACES_SEARCHES_PER_IP_PER_DAY, 24 * 60 * 60 * 1000))) {
      // Same answer as a failed lookup, so the visitor can still carry on with the details they typed,
      // plus Michael's note that a cap was hit.
      return Response.json({ candidates: [], lookupFailed: true, cap: capMessage() });
    }
  }
  try {
    const candidates = usingGoogle ? await searchPlaces(e.GOOGLE_PLACES_API_KEY!, name, town) : mockPlaces(name, town);
    return Response.json({ candidates });
  } catch (err) {
    if (err instanceof PlacesQuotaError) return Response.json({ candidates: [], lookupFailed: true, cap: capMessage() });
    console.error(JSON.stringify({ msg: "places search failed", err: String(err) }));
    // Let the user carry on with manual entry rather than blocking the check.
    return Response.json({ candidates: [], lookupFailed: true });
  }
}
