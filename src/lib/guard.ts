import { createHash } from "node:crypto";
import { NextRequest } from "next/server";

const limits = new Map<string, { until: number; hits: number }>();
const MAX_BUCKETS = 5000;

export function getClientKey(req: NextRequest, scope = ""): string {
  const ip =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  return createHash("sha256")
    .update(`${req.nextUrl.pathname}:${req.method}:${scope}:${ip}`)
    .digest("hex");
}

export function limited(
  req: NextRequest,
  max: number,
  period = 60000,
  scope = "",
) {
  const key = getClientKey(req, scope);
  const now = Date.now();
  for (const [k, v] of limits) {
    if (v.until <= now) limits.delete(k);
  }
  if (!limits.has(key) && limits.size >= MAX_BUCKETS) {
    const oldestKey = limits.keys().next().value;
    if (oldestKey) limits.delete(oldestKey);
  }
  const row = limits.get(key) || { until: now + period, hits: 0 };
  limits.set(key, row);
  return ++row.hits > max;
}

export function getAllowedOrigin(req: NextRequest): string | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;

  let originHost: string;
  let originNormalized: string;
  try {
    const parsed = new URL(origin);
    originHost = parsed.host.toLowerCase();
    originNormalized = parsed.origin.toLowerCase();
  } catch {
    return null;
  }

  const hostHeader = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    req.nextUrl.host
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  if (originHost === hostHeader) {
    return origin;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl) {
    try {
      if (new URL(siteUrl).origin.toLowerCase() === originNormalized) {
        return origin;
      }
    } catch {}
  }

  const extra = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (extra.includes(originNormalized)) {
    return origin;
  }

  return null;
}

export function isRequestOriginAllowed(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (origin) {
    return Boolean(getAllowedOrigin(req));
  }
  return req.headers.get("sec-fetch-site") !== "cross-site";
}

export async function readJsonBody(req: NextRequest, maxBytes = 12000) {
  const contentType = req.headers.get("content-type")?.toLowerCase() || "";
  if (!contentType.startsWith("application/json") || !isRequestOriginAllowed(req)) {
    return null;
  }
  const reader = req.body?.getReader();
  if (!reader) return null;
  let size = 0;
  let content = "";
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      content += decoder.decode(value, { stream: true });
    }
    return JSON.parse(content + decoder.decode());
  } catch {
    return null;
  }
}

export async function input(req: NextRequest) {
  return readJsonBody(req, 12000);
}
