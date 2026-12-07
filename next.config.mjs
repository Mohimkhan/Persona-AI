/** @type {import('next').NextConfig} */

const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [50, 75, 100],
    remotePatterns: [
      {
        hostname: "img.youtube.com",
      },
      {
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
