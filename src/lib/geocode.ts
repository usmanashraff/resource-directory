import { z } from "zod";

export type Coordinates = { latitude: number; longitude: number };

const endpoint = "https://nominatim.openstreetmap.org/search";
const timeoutMs = 5000;
// Nominatim's usage policy allows one request per second.
const minGapMs = 1100;

const resultsSchema = z
  .array(z.object({ lat: z.string(), lon: z.string() }))
  .min(1);

/** Reads the first match of a Nominatim reply, or null when it has none. */
export function parseGeocodeResponse(body: unknown): Coordinates | null {
  const parsed = resultsSchema.safeParse(body);

  if (!parsed.success) return null;

  const latitude = Number(parsed.data[0].lat);
  const longitude = Number(parsed.data[0].lon);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  return { latitude, longitude };
}

function getUserAgent() {
  // The service asks every client to say who it is. A contact address can be
  // added through the environment, so it is never written into the code.
  const contact = process.env.GEOCODER_CONTACT_EMAIL;

  return contact
    ? `ResourceDirectory/1.0 (${contact})`
    : "ResourceDirectory/1.0 (assessment project)";
}

let queue: Promise<unknown> = Promise.resolve();
let lastCallAt = 0;

/** Runs lookups one at a time, with a pause so the rate limit is kept. */
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCallAt + minGapMs - Date.now();

    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));

    lastCallAt = Date.now();

    return task();
  });

  // A failed lookup must not stop the ones queued behind it.
  queue = run.catch(() => undefined);

  return run;
}

/**
 * Finds the coordinates of a US address with OpenStreetMap's Nominatim, which
 * needs no key. It never throws: when the address is not found, or the
 * service is slow or down, it returns null and the caller carries on.
 */
export async function geocodeAddress(
  address: string,
): Promise<Coordinates | null> {
  const query = address.trim();

  if (!query) return null;

  const url = new URL(endpoint);

  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "us");

  try {
    return await enqueue(async () => {
      const response = await fetch(url, {
        headers: { "User-Agent": getUserAgent(), Accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });

      if (!response.ok) return null;

      return parseGeocodeResponse(await response.json());
    });
  } catch {
    return null;
  }
}
