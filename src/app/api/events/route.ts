import { NextResponse } from "next/server";
import { categoryEventSchema } from "@/features/analytics/event-schema";
import { recordCategoryEvents } from "@/features/analytics/record-events";
import { getClientIp } from "@/lib/client-ip";
import { rateLimit } from "@/lib/rate-limit";

// A request is a few numbers. Anything bigger is not from the site.
const maxBodyBytes = 1024;

/** Only the site's own pages may report events. */
function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) return true;

  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  const ip = await getClientIp();
  const limit = rateLimit(`events:${ip}`, 120, 60 * 1000);

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const text = await request.text();

  if (new TextEncoder().encode(text).length > maxBodyBytes) {
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  }

  let body: unknown;

  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = categoryEventSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const recorded = await recordCategoryEvents(parsed.data);

  return NextResponse.json({ recorded }, { status: 202 });
}
