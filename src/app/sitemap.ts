import type { MetadataRoute } from "next";
import { serviceRepository } from "@/lib/repository";
import { SITE_CONFIG } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const services = serviceRepository.getAllServices();
  const companies = serviceRepository.getAllCompanies();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/companies`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/benchmarks`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/inspect`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/nominate`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/changelog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/methodology`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
  ];

  const serviceRoutes: MetadataRoute.Sitemap = services.map((entry) => ({
    url: `${baseUrl}/service/${entry.record.slug}`,
    lastModified: new Date(entry.record.audit_metadata.last_verified_date),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  const companyRoutes: MetadataRoute.Sitemap = companies.map((company) => ({
    url: `${baseUrl}/company/${company.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: company.productCount >= 2 ? 0.8 : 0.6,
  }));

  return [...staticRoutes, ...serviceRoutes, ...companyRoutes];
}
