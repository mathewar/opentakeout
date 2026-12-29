import { Suspense } from "react";
import { serviceRepository } from "@/lib/repository";
import { SITE_CONFIG } from "@/lib/config";
import { toLeaderboardItem } from "@/lib/projections";
import { LeaderboardClient } from "@/components/LeaderboardClient";

export default function HomePage() {
  const verticals = serviceRepository.getVerticals();
  const verticalMap = new Map(verticals.map((v) => [v.slug, v]));
  const services = serviceRepository
    .getAllServices()
    .map((entry) => toLeaderboardItem(entry, verticalMap));
  const summary = serviceRepository.getEcosystemSummary();

  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const datasetJsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${SITE_CONFIG.name} — ${SITE_CONFIG.subtitle}`,
    description: SITE_CONFIG.description,
    url: baseUrl,
    license: "https://creativecommons.org/licenses/by/4.0/",
    isAccessibleForFree: true,
    creator: {
      "@type": "Organization",
      name: SITE_CONFIG.makerName,
      url: SITE_CONFIG.makerUrl,
    },
    keywords: [
      "CCPA",
      "CPRA",
      "data portability",
      "data takeout",
      "DSAR",
      "consumer privacy",
    ],
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: `${baseUrl}/api/v1/index.json`,
      },
      {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: `${baseUrl}/api/v1/index.csv`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(datasetJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6e6a62]">
            Loading US Data Portability Index…
          </div>
        }
      >
        <LeaderboardClient
          services={services}
          verticals={verticals}
          summary={summary}
        />
      </Suspense>
    </>
  );
}
