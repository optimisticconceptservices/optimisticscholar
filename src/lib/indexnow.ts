import "server-only";
import { createHash } from "node:crypto";
import { SITE_URL } from "./format";

/**
 * IndexNow: tells Bing, Yandex, Seznam, Naver and others the moment a page is
 * published or changed, so they re-crawl it quickly. (Google does not use IndexNow;
 * it reads the sitemap.) The key is derived from SESSION_SECRET, so no setup is needed;
 * it is published at /indexnow.txt as the protocol requires.
 */
export const indexNowKey = () =>
  process.env.SESSION_SECRET ? createHash("sha256").update(`indexnow:${process.env.SESSION_SECRET}`).digest("hex").slice(0, 32) : "";

export async function pingIndexNow(paths: string[]) {
  const key = indexNowKey();
  const host = new URL(SITE_URL).host;
  if (!key || /localhost|127\.0\.0\.1|\.local$/.test(host) || !paths.length) return;
  try {
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation: `${SITE_URL}/indexnow.txt`, urlList: paths.map((p) => `${SITE_URL}${p}`) }),
      signal: AbortSignal.timeout(4000),
    });
  } catch { /* never block saving because a search engine is slow */ }
}
