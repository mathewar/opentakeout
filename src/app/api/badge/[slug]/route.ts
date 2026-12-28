import { NextResponse } from "next/server";
import { serviceRepository } from "@/lib/repository";
import type { LetterGrade } from "@/schema/score";

export const dynamic = "force-static";

const GRADE_COLORS: Record<LetterGrade, string> = {
  A: "#146c43",
  B: "#2d7a4f",
  C: "#b7791f",
  D: "#c05621",
  F: "#b91c1c",
};

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function estimateTextWidth(text: string): number {
  return Math.round(text.length * 6.7 + 18);
}

export async function generateStaticParams() {
  return serviceRepository.getAllServices().map((entry) => ({
    slug: entry.record.slug,
  }));
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const entry = serviceRepository.getServiceBySlug(slug);

  if (!entry) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const leftLabel = "OpenTakeout";
  const midLabel = entry.record.name;
  const rightLabel = `Grade ${entry.score.grade} · ${entry.score.compositeScore}/100`;

  const leftWidth = estimateTextWidth(leftLabel);
  const midWidth = estimateTextWidth(midLabel);
  const rightWidth = estimateTextWidth(rightLabel);
  const totalWidth = leftWidth + midWidth + rightWidth;
  const height = 24;

  const gradeColor = GRADE_COLORS[entry.score.grade];
  const ariaTitle = `${entry.record.name} OpenTakeout Data Portability Rating: ${rightLabel}`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${height}" role="img" aria-label="${escapeXml(
    ariaTitle
  )}">
  <title>${escapeXml(ariaTitle)}</title>
  <clipPath id="r">
    <rect width="${totalWidth}" height="${height}" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="${height}" fill="#141413"/>
    <rect x="${leftWidth}" width="${midWidth}" height="${height}" fill="#f1efe9"/>
    <rect x="${leftWidth + midWidth}" width="${rightWidth}" height="${height}" fill="${gradeColor}"/>
  </g>
  <g font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="11" font-weight="600" text-anchor="middle">
    <text x="${Math.round(leftWidth / 2)}" y="16" fill="#faf9f6">${escapeXml(leftLabel)}</text>
    <text x="${leftWidth + Math.round(midWidth / 2)}" y="16" fill="#141413">${escapeXml(
    midLabel
  )}</text>
    <text x="${leftWidth + midWidth + Math.round(rightWidth / 2)}" y="16" fill="#ffffff">${escapeXml(
    rightLabel
  )}</text>
  </g>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
