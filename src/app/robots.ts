import type { MetadataRoute } from "next";

// /robots.txt: this is a private app. Only the landing page and the two legal
// pages are meant to be found by search engines.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms"],
        disallow: ["/home", "/library", "/bookshelf", "/statistics", "/settings", "/api/", "/auth/", "/login", "/signup", "/forgot-password", "/reset-password"],
      },
    ],
  };
}
