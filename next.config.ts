import type { NextConfig } from "next";

export default {
  // Room for a 4 MB attachment. Vercel itself stops at 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
} satisfies NextConfig;
