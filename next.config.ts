import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  allowedDevOrigins: [
    "**.run.app",
    "**.aistudio.google.com",
    "aistudio.google.com",
    "**.googleusercontent.com",
    "127.0.0.1",
    "localhost",
  ],
  serverExternalPackages: ["unpdf", "mammoth", "pdf-lib"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default config;
