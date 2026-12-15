/**
 * IndexNow key file. Search engines fetch it to confirm the backend's IndexNow
 * pings really come from this site; the key is public by design.
 */
export const dynamic = "force-dynamic";

export function GET() {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
