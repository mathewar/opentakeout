import { Suspense } from "react";
import { serviceRepository } from "@/lib/repository";
import { LeaderboardClient } from "@/components/LeaderboardClient";

export default function HomePage() {
  const services = serviceRepository.getAllServices();
  const verticals = serviceRepository.getVerticals();
  const summary = serviceRepository.getEcosystemSummary();

  return (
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
  );
}
