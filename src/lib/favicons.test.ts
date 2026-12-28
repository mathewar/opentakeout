import { describe, expect, it } from "vitest";
import {
  getAllowedFaviconHosts,
  getFaviconApiUrl,
  getParentDomain,
  isAllowedFaviconHost,
  normalizeFaviconHost,
} from "./favicons";

describe("Privacy-First Favicon Normalization & Allowlist", () => {
  it("normalizes domains with paths, protocols, and www cleanly", () => {
    expect(normalizeFaviconHost("icloud.com/photos")).toBe("icloud.com");
    expect(normalizeFaviconHost("https://www.amazon.com/gp/privacy")).toBe("amazon.com");
    expect(normalizeFaviconHost("mail.google.com")).toBe("mail.google.com");
    expect(normalizeFaviconHost("localhost:3000")).toBe("");
    expect(normalizeFaviconHost("127.0.0.1")).toBe("");
  });

  it("extracts parent domains for subdomain fallbacks", () => {
    expect(getParentDomain("nrc.nike.com")).toBe("nike.com");
    expect(getParentDomain("mail.google.com")).toBe("google.com");
    expect(getParentDomain("nike.com")).toBeNull();
  });

  it("allowlists indexed product and company domains while rejecting arbitrary external hosts", () => {
    const allowed = getAllowedFaviconHosts();
    expect(allowed.size).toBeGreaterThanOrEqual(200);
    expect(isAllowedFaviconHost("mail.google.com")).toBe(true);
    expect(isAllowedFaviconHost("google.com")).toBe(true);
    expect(isAllowedFaviconHost("icloud.com")).toBe(true);
    expect(isAllowedFaviconHost("outlook.live.com")).toBe(true);
    expect(isAllowedFaviconHost("evil-ssrf-target.example")).toBe(false);
    expect(isAllowedFaviconHost("169.254.169.254")).toBe(false);
    expect(getFaviconApiUrl("icloud.com/photos")).toBe("/api/favicon/icloud.com");
  });
});
