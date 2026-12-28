import { NextResponse } from "next/server";
import {
  getParentDomain,
  isAllowedFaviconHost,
  normalizeFaviconHost,
} from "@/lib/favicons";

export const dynamic = "force-dynamic";

const ALLOWED_CONTENT_TYPES = [
  "image/png",
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/webp",
  "image/svg+xml",
  "image/jpeg",
  "image/gif",
];

interface FetchedIcon {
  buffer: ArrayBuffer;
  contentType: string;
}

async function fetchImageUrl(url: string): Promise<FetchedIcon | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "image/png,image/webp,image/x-icon,image/*,*/*;q=0.8",
      },
    });
    if (!res.ok) return null;

    const rawType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_CONTENT_TYPES.includes(rawType)) return null;

    const buffer = await res.arrayBuffer();
    // Reject empty payloads or tiny 1x1 / generic 16x16 placeholder blobs (< 120 bytes)
    if (buffer.byteLength < 120 || buffer.byteLength > 512 * 1024) {
      return null;
    }

    return { buffer, contentType: rawType };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ host: string }> }
) {
  const { host: rawHost } = await context.params;
  const host = normalizeFaviconHost(decodeURIComponent(rawHost));

  // Strict SSRF guardrail: only serve domains explicitly indexed in OpenTakeout
  if (!host || !isAllowedFaviconHost(host)) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "Cache-Control": "public, max-age=3600" },
    });
  }

  const parent = getParentDomain(host);
  const candidates = [
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`,
    `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`,
    ...(parent
      ? [
          `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parent)}&sz=128`,
          `https://icons.duckduckgo.com/ip3/${encodeURIComponent(parent)}.ico`,
        ]
      : []),
  ];

  for (const url of candidates) {
    const icon = await fetchImageUrl(url);
    if (icon) {
      return new NextResponse(icon.buffer, {
        status: 200,
        headers: {
          "Content-Type": icon.contentType,
          "Cache-Control":
            "public, max-age=604800, s-maxage=2592000, stale-while-revalidate=2592000",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  return new NextResponse("Icon Unavailable", {
    status: 404,
    headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" },
  });
}
