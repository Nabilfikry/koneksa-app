import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // Gambar unggahan disajikan NestJS; di produksi (Vercel) diarahkan oleh vercel.json.
  async rewrites() {
    const api = (process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:4000").replace(/\/+$/, "");
    return [{ source: "/api/uploads/:id", destination: `${api}/api/uploads/:id` }];
  },
};

export default nextConfig;
