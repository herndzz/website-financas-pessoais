import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/index.html",
        destination: "/",
        permanent: true,
      },
      {
        source: "/painel/painel.html",
        destination: "/painel",
        permanent: true,
      },
      {
        source: "/entrar/entrar.html",
        destination: "/entrar",
        permanent: true,
      },
      {
        source: "/cadastrar/cadastrar.html",
        destination: "/cadastrar",
        permanent: true,
      },
      {
        source: "/educacao-financeira/educacao-financeira.html",
        destination: "/educacao-financeira",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
