/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  experimental: {
    webpackBuildWorker: true,
    parallelServerBuildTraces: true,
    parallelServerCompiles: true,
  },
  // The site's own pictures, videos and fonts: kept for a week, then refreshed
  // in the background. To change one sooner, give the file a new name.
  async headers() {
    return [
      {
        source:
          '/(auth|explore|fonts|home|icons|jointheteam|user)/(.*)\\.(avif|gif|ico|jpeg|jpg|mp4|png|svg|ttf|webm|webp|woff|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=2592000',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/home',
        destination: '/',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
