import { storage, storedNamePattern } from "@/lib/storage";

const contentTypes: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

/** Serves an uploaded image. Only names this app created are ever read. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;

  if (!storedNamePattern.test(name)) {
    return new Response("Not found", { status: 404 });
  }

  const bytes = await storage.read(name);

  if (!bytes) return new Response("Not found", { status: 404 });

  const extension = name.slice(name.lastIndexOf(".") + 1);

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentTypes[extension] ?? "application/octet-stream",
      // The name is random and a file never changes, so it can be kept for good.
      "Cache-Control": "public, max-age=31536000, immutable",
      // Stop a browser from guessing a different type from the content.
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
