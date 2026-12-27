import { CheckCircle2, Clock3, FileCheck2 } from "lucide-react";
import type { ServiceRecord } from "@/schema/service";
import { cn } from "@/lib/cn";

interface VerificationBadgeProps {
  level: ServiceRecord["audit_metadata"]["verification_level"];
  verifiedDate?: string;
  compact?: boolean;
  className?: string;
}

export function VerificationBadge({
  level,
  verifiedDate,
  compact = false,
  className,
}: VerificationBadgeProps) {
  if (level === "hands_on_tested") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-sm border border-[#146c43]/30 bg-[#e7f4ed] px-2 py-0.5 text-xs font-medium text-[#0f5132]",
          className
        )}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>
          Hands-On Tested{verifiedDate && !compact ? ` · ${verifiedDate}` : ""}
        </span>
      </span>
    );
  }

  if (level === "policy_and_docs_verified") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-sm border border-[#0f4c5c]/30 bg-[#eaf3f5] px-2 py-0.5 text-xs font-medium text-[#0f4c5c]",
          className
        )}
      >
        <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
        <span>
          Docs Verified{verifiedDate && !compact ? ` · ${verifiedDate}` : ""}
        </span>
      </span>
    );
  }

  // Explicit honesty badge required by Section 8 of the spec
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border border-[#b7791f]/35 bg-[#fef6e4] px-2 py-0.5 text-xs font-medium text-[#8a560b]",
        className
      )}
    >
      <Clock3 className="h-3.5 w-3.5 shrink-0" />
      <span>
        {compact
          ? "Baseline Audit · Deep Test Pending"
          : "Baseline Policy Audit — Deep Archive Test Pending"}
      </span>
    </span>
  );
}
