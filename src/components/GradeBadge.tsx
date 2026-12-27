import type { Grade } from "@/schema/score";
import { cn } from "@/lib/cn";

export const GRADE_STYLES: Record<
  Grade,
  {
    solid: string;
    soft: string;
    border: string;
    ring: string;
    hex: string;
    softHex: string;
  }
> = {
  A: {
    solid: "bg-[#146c43] text-white",
    soft: "bg-[#e7f4ed] text-[#0f5132]",
    border: "border-[#146c43]/30",
    ring: "ring-[#146c43]",
    hex: "#146c43",
    softHex: "#e7f4ed",
  },
  B: {
    solid: "bg-[#2f855a] text-white",
    soft: "bg-[#ecf7f0] text-[#22543d]",
    border: "border-[#2f855a]/30",
    ring: "ring-[#2f855a]",
    hex: "#2f855a",
    softHex: "#ecf7f0",
  },
  C: {
    solid: "bg-[#b7791f] text-white",
    soft: "bg-[#fef6e4] text-[#8a560b]",
    border: "border-[#b7791f]/35",
    ring: "ring-[#b7791f]",
    hex: "#b7791f",
    softHex: "#fef6e4",
  },
  D: {
    solid: "bg-[#c05621] text-white",
    soft: "bg-[#fdf0e8] text-[#9c4221]",
    border: "border-[#c05621]/35",
    ring: "ring-[#c05621]",
    hex: "#c05621",
    softHex: "#fdf0e8",
  },
  F: {
    solid: "bg-[#b91c1c] text-white",
    soft: "bg-[#fdecec] text-[#991b1b]",
    border: "border-[#b91c1c]/35",
    ring: "ring-[#b91c1c]",
    hex: "#b91c1c",
    softHex: "#fdecec",
  },
};

interface GradeBadgeProps {
  grade: Grade;
  score?: number;
  size?: "sm" | "md" | "lg";
  showMax?: boolean;
  className?: string;
}

export function GradeBadge({
  grade,
  score,
  size = "md",
  showMax = false,
  className,
}: GradeBadgeProps) {
  const styles = GRADE_STYLES[grade];

  if (size === "lg") {
    return (
      <div
        className={cn(
          "inline-flex items-stretch overflow-hidden rounded-sm border",
          styles.border,
          className
        )}
      >
        <div
          className={cn(
            "flex w-16 items-center justify-center font-serif text-4xl font-bold leading-none",
            styles.solid
          )}
        >
          {grade}
        </div>
        {typeof score === "number" && (
          <div className={cn("flex flex-col justify-center px-3.5 py-2", styles.soft)}>
            <span className="font-mono text-2xl font-bold leading-none tabular-nums">
              {score}
              {showMax && <span className="text-sm font-normal opacity-75"> / 100</span>}
            </span>
            <span className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider opacity-80">
              Composite Score
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center overflow-hidden rounded-sm border font-mono tabular-nums",
        styles.border,
        size === "sm" ? "text-xs" : "text-sm",
        className
      )}
    >
      <span
        className={cn(
          "inline-flex items-center justify-center font-bold",
          styles.solid,
          size === "sm" ? "h-5 w-5 text-xs" : "h-6 w-6 text-sm"
        )}
      >
        {grade}
      </span>
      {typeof score === "number" && (
        <span
          className={cn(
            "font-semibold",
            styles.soft,
            size === "sm" ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs"
          )}
        >
          {score}
          {showMax ? "/100" : ""}
        </span>
      )}
    </span>
  );
}

export function ServiceMonogram({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const sizeClass =
    size === "lg"
      ? "h-12 w-12 text-base"
      : size === "sm"
        ? "h-7 w-7 text-[11px]"
        : "h-9 w-9 text-xs";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-sm border border-[#dfdbd2] bg-[#f1efe9] font-mono font-bold text-[#141413]",
        sizeClass
      )}
    >
      {initials || name.slice(0, 2).toUpperCase()}
    </span>
  );
}
