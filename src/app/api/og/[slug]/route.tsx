import { ImageResponse } from "next/og";
import { serviceRepository } from "@/lib/repository";
import { SITE_CONFIG } from "@/lib/config";
import { formatSpeedBucket, FRICTION_FLAG_META } from "@/engine/scorer";
import type { CRRatingTier, DimensionId, Grade } from "@/schema/score";

const GRADE_HEX: Record<Grade, { bg: string; soft: string; text: string }> = {
  A: { bg: "#146c43", soft: "#e7f4ed", text: "#0f5132" },
  B: { bg: "#2f855a", soft: "#ecf7f0", text: "#22543d" },
  C: { bg: "#b7791f", soft: "#fef6e4", text: "#8a560b" },
  D: { bg: "#c05621", soft: "#fdf0e8", text: "#9c4221" },
  F: { bg: "#b91c1c", soft: "#fdecec", text: "#991b1b" },
};

const TIER_HEX: Record<CRRatingTier, string> = {
  5: "#146c43",
  4: "#2f855a",
  3: "#b7791f",
  2: "#c05621",
  1: "#b91c1c",
};

const DIM_ORDER: DimensionId[] = [
  "format",
  "completeness",
  "friction",
  "speed",
  "governance",
];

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
    return new Response("Service not found", { status: 404 });
  }

  const { record, score } = entry;
  const vertical = serviceRepository.getVerticalBySlug(record.vertical);
  const summary = serviceRepository.getEcosystemSummary();
  const colors = GRADE_HEX[score.grade];

  const verticalRankLabel = `#${entry.verticalRank} of ${entry.verticalTotal} in ${
    vertical?.shortName ?? record.vertical
  }`;
  const overallRankLabel = `Overall #${entry.overallRank}/${summary.totalServices}`;
  const companySubline = `${record.parent_company} · ${record.primary_domain}`;
  const waitLabel = `Wait: ${formatSpeedBucket(record.delivery_sla.typical_speed_bucket)}`;
  const formatsLabel = `Formats: ${record.export_format.file_formats
    .slice(0, 3)
    .map((f) => (f === "MEDIA_ORIGINAL" ? "MEDIA" : f))
    .join(", ")}`;
  const parityLabel =
    record.governance.geographic_parity === "all_us_users"
      ? "All US Users"
      : record.governance.geographic_parity === "state_gated_only"
        ? "State-Gated"
        : "Blocked";
  const crTierLabel = `Tier ${score.crTier} / 5`;
  const siteHost = SITE_CONFIG.siteUrl
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
  const canonicalPath = `${siteHost}/service/${record.slug}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f7f6f2",
          color: "#141413",
          padding: "44px 52px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Masthead */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid #141413",
            paddingBottom: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                backgroundColor: "#141413",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "18px",
              }}
            >
              OT
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "22px", fontWeight: 700, lineHeight: 1.1 }}>
                OpenTakeout
              </span>
              <span
                style={{
                  fontSize: "13px",
                  color: "#6e6a62",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                US Data Portability Index · CCPA / CPRA Scorecard
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "15px",
              color: "#4a4843",
            }}
          >
            <span>{verticalRankLabel}</span>
            <span>·</span>
            <span>{overallRankLabel}</span>
          </div>
        </div>

        {/* Center Hero: Company + Grade */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: "24px",
            gap: "32px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                display: "flex",
                fontSize: "48px",
                fontWeight: 700,
                lineHeight: 1.08,
              }}
            >
              {record.name}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "20px",
                color: "#57534e",
                marginTop: "8px",
              }}
            >
              {companySubline}
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                marginTop: "20px",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  backgroundColor: "#ffffff",
                  border: "1px solid #dfdbd2",
                  padding: "8px 14px",
                  fontSize: "16px",
                  fontWeight: 600,
                }}
              >
                {waitLabel}
              </div>
              <div
                style={{
                  display: "flex",
                  backgroundColor: "#ffffff",
                  border: "1px solid #dfdbd2",
                  padding: "8px 14px",
                  fontSize: "16px",
                  fontWeight: 600,
                }}
              >
                {formatsLabel}
              </div>
              <div
                style={{
                  display: "flex",
                  backgroundColor: "#ffffff",
                  border: "1px solid #dfdbd2",
                  padding: "8px 14px",
                  fontSize: "16px",
                  fontWeight: 600,
                }}
              >
                {parityLabel}
              </div>
            </div>
          </div>

          {/* Big Grade Card */}
          <div
            style={{
              display: "flex",
              border: `3px solid ${colors.bg}`,
              backgroundColor: "#ffffff",
            }}
          >
            <div
              style={{
                width: "136px",
                height: "152px",
                backgroundColor: colors.bg,
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "88px",
                fontWeight: 700,
              }}
            >
              {score.grade}
            </div>
            <div
              style={{
                width: "168px",
                height: "152px",
                backgroundColor: colors.soft,
                color: colors.text,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: "44px",
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {String(score.compositeScore)}
              </div>
              <div style={{ display: "flex", fontSize: "16px", marginTop: "4px" }}>
                out of 100
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "13px",
                  fontWeight: 700,
                  marginTop: "10px",
                  textTransform: "uppercase",
                }}
              >
                {crTierLabel}
              </div>
            </div>
          </div>
        </div>

        {/* 5 Dimension Strip */}
        <div
          style={{
            display: "flex",
            gap: "14px",
            marginTop: "26px",
          }}
        >
          {DIM_ORDER.map((id) => {
            const dim = score.dimensions[id];
            const tierColor = TIER_HEX[dim.crTier];
            const ptsText = `${dim.points} / ${dim.maxPoints}`;
            return (
              <div
                key={id}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: "#ffffff",
                  border: "1px solid #dfdbd2",
                  padding: "14px 16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span style={{ fontSize: "14px", fontWeight: 700, color: "#4a4843" }}>
                    {dim.shortLabel}
                  </span>
                  <div
                    style={{
                      width: "22px",
                      height: "22px",
                      borderRadius: "999px",
                      backgroundColor: dim.crTier >= 4 ? tierColor : "#ffffff",
                      border: `3px solid ${tierColor}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: dim.crTier >= 4 ? "#ffffff" : tierColor,
                      fontSize: "11px",
                      fontWeight: 700,
                    }}
                  >
                    {String(dim.crTier)}
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "22px",
                    fontWeight: 700,
                    marginTop: "8px",
                  }}
                >
                  {ptsText}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Friction Strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: "20px",
            paddingTop: "14px",
            borderTop: "1px solid #dfdbd2",
            fontSize: "15px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontWeight: 700, color: "#4a4843" }}>Friction Flags:</span>
            {record.friction_flags.length === 0 ? (
              <span style={{ color: "#146c43", fontWeight: 600 }}>None Flagged</span>
            ) : (
              record.friction_flags.slice(0, 3).map((flag) => (
                <span
                  key={flag}
                  style={{
                    backgroundColor: "#fdecec",
                    color: "#991b1b",
                    border: "1px solid #f5c2c2",
                    padding: "4px 10px",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  {FRICTION_FLAG_META[flag].shortLabel}
                </span>
              ))
            )}
          </div>
          <span style={{ color: "#6e6a62", fontSize: "14px" }}>{canonicalPath}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
