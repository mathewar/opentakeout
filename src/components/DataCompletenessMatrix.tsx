import { Check, Minus, X } from "lucide-react";
import type { DataLayerCoverage, ServiceRecord } from "@/schema/service";
import { cn } from "@/lib/cn";

interface DataCompletenessMatrixProps {
  completeness: ServiceRecord["completeness"];
  isPendingDeepAudit: boolean;
}

const LAYER_LABELS: Array<{
  key:
    | "layer_a_provided_content"
    | "layer_b_transactional_history"
    | "layer_c_metadata_graph"
    | "layer_d_inferred_and_ai";
  code: string;
  title: string;
  subtitle: string;
}> = [
  {
    key: "layer_a_provided_content",
    code: "Layer A",
    title: "User-Provided Content",
    subtitle: "Profile, posts, uploads, authored files",
  },
  {
    key: "layer_b_transactional_history",
    code: "Layer B",
    title: "Transactional & Activity",
    subtitle: "Orders, logs, playback, prompt history",
  },
  {
    key: "layer_c_metadata_graph",
    code: "Layer C",
    title: "Account Graph & Metadata",
    subtitle: "Contacts, devices, login timestamps",
  },
  {
    key: "layer_d_inferred_and_ai",
    code: "Layer D",
    title: "Inferred & AI Memory",
    subtitle: "Ad segments, preference profiles, AI memory",
  },
];

function CoveragePill({ coverage }: { coverage: DataLayerCoverage }) {
  switch (coverage) {
    case "full":
      return (
        <span className="inline-flex items-center gap-1 rounded-sm bg-[#e7f4ed] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f5132]">
          <Check className="h-3 w-3" />
          Full
        </span>
      );
    case "partial":
      return (
        <span className="inline-flex items-center gap-1 rounded-sm bg-[#fef6e4] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#8a560b]">
          <Minus className="h-3 w-3" />
          Partial
        </span>
      );
    case "excluded":
      return (
        <span className="inline-flex items-center gap-1 rounded-sm bg-[#fdecec] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#991b1b]">
          <X className="h-3 w-3" />
          Excluded
        </span>
      );
    case "not_applicable":
      return (
        <span className="inline-flex items-center rounded-sm bg-[#f1efe9] px-2 py-0.5 font-mono text-[11px] font-medium text-[#6e6a62]">
          N/A
        </span>
      );
  }
}

export function DataCompletenessMatrix({
  completeness,
  isPendingDeepAudit,
}: DataCompletenessMatrixProps) {
  return (
    <section className="rounded-sm border border-[#dfdbd2] bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ece8df] pb-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#141413]">
            What&apos;s Included vs. Excluded
          </h2>
          <p className="mt-1 text-sm text-[#57534e]">
            Evaluated across the four CCPA/CPRA personal data layers and documented archive
            categories.
          </p>
        </div>
        {isPendingDeepAudit && (
          <span className="font-mono text-[11px] text-[#8a560b]">
            Baseline policy inventory — hands-on archive inspection pending
          </span>
        )}
      </div>

      {/* 4 Standardized Data Layer Tiles */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LAYER_LABELS.map((layer) => {
          const coverage = completeness[layer.key];
          return (
            <div
              key={layer.key}
              className="rounded-sm border border-[#ece8df] bg-[#faf9f6] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6e6a62]">
                  {layer.code}
                </span>
                <CoveragePill coverage={coverage} />
              </div>
              <div className="mt-1.5 text-sm font-semibold text-[#141413]">
                {layer.title}
              </div>
              <div className="mt-0.5 text-xs text-[#6e6a62]">{layer.subtitle}</div>
            </div>
          );
        })}
      </div>

      {/* Detailed Dataset Matrix */}
      <div className="mt-5 overflow-x-auto rounded-sm border border-[#ece8df]">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#dfdbd2] bg-[#f1efe9] font-mono text-[11px] uppercase tracking-wider text-[#4a4843]">
              <th className="px-3.5 py-2.5">Data Category</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5">Formats</th>
              <th className="px-3.5 py-2.5">Example Filenames</th>
              <th className="px-3.5 py-2.5">Lookback Limit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ece8df]">
            {completeness.datasets.map((item) => (
              <tr key={item.category_name} className="align-top">
                <td className="px-3.5 py-3">
                  <div className="font-semibold text-[#141413]">
                    {item.category_name}
                  </div>
                  {item.notes && (
                    <p className="mt-1 text-xs leading-relaxed text-[#57534e]">
                      {item.notes}
                    </p>
                  )}
                </td>
                <td className="px-3.5 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold capitalize",
                      item.status === "included" && "bg-[#e7f4ed] text-[#0f5132]",
                      item.status === "partial" && "bg-[#fef6e4] text-[#8a560b]",
                      item.status === "excluded" && "bg-[#fdecec] text-[#991b1b]"
                    )}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="px-3.5 py-3">
                  {item.file_formats.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {item.file_formats.map((f) => (
                        <span
                          key={f}
                          className="rounded-sm border border-[#dfdbd2] bg-[#faf9f6] px-1.5 py-0.5 font-mono text-[11px] text-[#4a4843]"
                        >
                          {f === "MEDIA_ORIGINAL" ? "MEDIA" : f}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="font-mono text-xs text-[#6e6a62]">—</span>
                  )}
                </td>
                <td className="px-3.5 py-3">
                  {item.example_filenames && item.example_filenames.length > 0 ? (
                    <ul className="space-y-1 font-mono text-[11px] text-[#0f4c5c]">
                      {item.example_filenames.map((fn) => (
                        <li key={fn} className="break-all">
                          {fn}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-xs italic text-[#6e6a62]">
                      {isPendingDeepAudit ? "Pending hands-on archive check" : "Not specified"}
                    </span>
                  )}
                </td>
                <td className="px-3.5 py-3 text-xs text-[#4a4843]">
                  {item.lookback_limit ? (
                    <span className="font-medium text-[#9c4221]">
                      {item.lookback_limit}
                    </span>
                  ) : (
                    <span className="font-mono text-[#0f5132]">Lifetime / Full</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
