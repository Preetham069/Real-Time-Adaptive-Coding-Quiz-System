import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://127.0.0.1:8000/:path*", // Proxy to Python backend
      },
      {
        source: "/auth/:path*",
        destination: "http://127.0.0.1:8000/auth/:path*", // Proxy auth endpoints
      },
      {
        source: "/users/:path*",
        destination: "http://127.0.0.1:8000/users/:path*", // Proxy user endpoints
      },
      {
        source: "/quizzes/:path*",
        destination: "http://127.0.0.1:8000/quizzes/:path*", // Proxy quizzes endpoints
      }
    ];
  },
};

export default nextConfig;
