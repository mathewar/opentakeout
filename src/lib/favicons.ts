import { serviceRepository } from "./repository";
import seededNominations from "../../data/nominations.json";

/**
 * Extracts a clean lowercase hostname suitable for favicon lookup.
 * e.g. "https://www.icloud.com/photos" -> "icloud.com"
 *      "mail.google.com"               -> "mail.google.com"
 */
export function normalizeFaviconHost(domain: string): string {
  const cleaned = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0]
    .replace(/:\d+$/, "");

  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleaned)) {
    return "";
  }
  return cleaned;
}

/**
 * Returns the parent registrable domain for a subdomain host, or null if already apex.
 * e.g. "nrc.nike.com" -> "nike.com", "nike.com" -> null
 */
export function getParentDomain(host: string): string | null {
  const parts = host.split(".");
  if (parts.length <= 2) return null;
  // Preserve common two-part ccTLD suffixes like .co.uk
  const tail2 = parts.slice(-2).join(".");
  if (
    ["co.uk", "com.au", "co.jp", "com.br", "org.uk"].includes(tail2) &&
    parts.length <= 3
  ) {
    return null;
  }
  return parts.slice(1).join(".");
}

export function getFaviconApiUrl(domain: string): string | null {
  const host = normalizeFaviconHost(domain);
  if (!host) return null;
  return `/api/favicon/${encodeURIComponent(host)}`;
}

let cachedAllowedHosts: Set<string> | null = null;

/**
 * Strict SSRF allowlist derived solely from our compiled OpenTakeout dataset
 * (all indexed product primary domains, company rollup domains, and queued nominations).
 */
export function getAllowedFaviconHosts(): Set<string> {
  if (cachedAllowedHosts) return cachedAllowedHosts;

  const hosts = new Set<string>();
  for (const entry of serviceRepository.getAllServices()) {
    const host = normalizeFaviconHost(entry.record.primary_domain);
    if (host) hosts.add(host);
  }
  for (const company of serviceRepository.getAllCompanies()) {
    const host = normalizeFaviconHost(company.primaryDomain);
    if (host) hosts.add(host);
  }
  for (const nom of seededNominations) {
    const host = normalizeFaviconHost(nom.domain);
    if (host) hosts.add(host);
  }
  cachedAllowedHosts = hosts;
  return hosts;
}

export function isAllowedFaviconHost(host: string): boolean {
  const normalized = normalizeFaviconHost(host);
  if (!normalized) return false;
  return getAllowedFaviconHosts().has(normalized);
}
