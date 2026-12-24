import { dict } from "@/dictionaries";

/**
 * Public address of the site: site.url in en.json if set, otherwise the
 * production domain Vercel provides, otherwise the local dev server.
 */
export const siteUrl = (
  dict.site.url ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
