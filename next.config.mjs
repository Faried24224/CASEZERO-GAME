/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    '127.0.0.1',
    'localhost',
    '**.localhost',
    '**.run.app',
    '**.aistudio.google.com',
    'aistudio.google.com',
  ],
}

export default nextConfig
