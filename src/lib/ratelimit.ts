import "server-only";
import { headers } from "next/headers";

/**
 * Simple in-memory rate limiter. Good enough for one server; if you later run
 * several instances, swap this for a shared store (e.g. Upstash Redis).
 */
const hits = new Map<string, { count: number; reset: number }>();

export async function clientIp() {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

export async function allow(bucket: string, limit: number, windowSeconds: number) {
  const key = `${bucket}:${await clientIp()}`;
  const now = Date.now();
  const cur = hits.get(key);
  if (!cur || cur.reset < now) {
    hits.set(key, { count: 1, reset: now + windowSeconds * 1000 });
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return true;
  }
  cur.count += 1;
  return cur.count <= limit;
}
