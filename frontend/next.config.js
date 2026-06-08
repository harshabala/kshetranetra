/** @type {import('next').NextConfig} */
// BACKEND_URL: server-side proxy target (use http://backend:8000 in Docker).
// NEXT_PUBLIC_API_URL: browser-facing API host when not using same-origin rewrites.
const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;