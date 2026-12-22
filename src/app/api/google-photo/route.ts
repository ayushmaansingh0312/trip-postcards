/**
 * Pass-through for Google Photos images, used only when the browser can't fetch them directly
 * (Google's image URLs may not send CORS headers). Nothing is stored or logged.
 */
export async function GET(req: Request): Promise<Response> {
  const auth = req.headers.get("authorization");
  const raw = new URL(req.url).searchParams.get("url");
  if (!auth?.startsWith("Bearer ") || !raw) return new Response("Bad request", { status: 400 });

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return new Response("Bad url", { status: 400 });
  }
  // Only proxy Google's photo hosts, so this can't be used to fetch arbitrary URLs.
  if (url.protocol !== "https:" || !url.hostname.endsWith(".googleusercontent.com")) {
    return new Response("Host not allowed", { status: 400 });
  }

  const upstream = await fetch(url, { headers: { Authorization: auth }, redirect: "error" }).catch(() => null);
  if (!upstream?.ok) return new Response("Upstream error", { status: upstream?.status ?? 502 });
  const type = upstream.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) return new Response("Not an image", { status: 415 });

  return new Response(upstream.body, {
    headers: { "content-type": type, "cache-control": "private, no-store" },
  });
}
