"use client";

import { memo, useState } from "react";
import { cn } from "@/lib/cn";

interface ServiceIconProps {
  name: string;
  domain?: string;
  size?: "sm" | "md" | "lg";
}

function getInitials(name: string): string {
  const initials = name
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return initials || name.slice(0, 2).toUpperCase();
}

function normalizeHostClient(domain?: string): string {
  if (!domain) return "";
  const cleaned = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0]
    .replace(/:\d+$/, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleaned) ? cleaned : "";
}

export const ServiceIcon = memo(function ServiceIcon({
  name,
  domain,
  size = "md",
}: ServiceIconProps) {
  const host = normalizeHostClient(domain);
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">(
    host ? "loading" : "failed"
  );

  const containerSize =
    size === "lg"
      ? "h-12 w-12 text-base"
      : size === "sm"
        ? "h-7 w-7 text-[11px]"
        : "h-9 w-9 text-xs";

  const imgSize =
    size === "lg" ? "h-8 w-8" : size === "sm" ? "h-4.5 w-4.5" : "h-5.5 w-5.5";

  const initials = getInitials(name);
  const showImage = Boolean(host) && status !== "failed";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm border font-mono font-bold text-[#141413] transition-colors",
        status === "loaded"
          ? "border-[#dfdbd2] bg-white"
          : "border-[#dfdbd2] bg-[#f1efe9]",
        containerSize
      )}
    >
      {status !== "loaded" && <span>{initials}</span>}
      {showImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={host}
          src={`/api/favicon/${encodeURIComponent(host)}`}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth >= 16 && img.naturalHeight >= 16) {
              setStatus("loaded");
            } else {
              setStatus("failed");
            }
          }}
          onError={() => setStatus("failed")}
          className={cn(
            "object-contain transition-opacity duration-150",
            imgSize,
            status === "loaded" ? "opacity-100" : "pointer-events-none absolute opacity-0"
          )}
        />
      )}
    </span>
  );
});
