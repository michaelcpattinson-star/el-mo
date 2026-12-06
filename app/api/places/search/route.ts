import { z } from "zod";
import { env } from "@/lib/env";
import { mockPlaces, searchPlaces } from "@/lib/places";

const Body = z.object({ name: z.string().trim().min(2).max(120), town: z.string().trim().min(2).max(80) });

/** "Is this you?" lookup. */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please enter your business name and town." }, { status: 400 });
  const { name, town } = parsed.data;
  const e = env();
  try {
    const candidates = e.MOCK_ENGINES || !e.GOOGLE_PLACES_API_KEY ? mockPlaces(name, town) : await searchPlaces(e.GOOGLE_PLACES_API_KEY, name, town);
    return Response.json({ candidates });
  } catch (err) {
    console.error(JSON.stringify({ msg: "places search failed", err: String(err) }));
    // Let the user carry on with manual entry rather than blocking the check.
    return Response.json({ candidates: [], lookupFailed: true });
  }
}
