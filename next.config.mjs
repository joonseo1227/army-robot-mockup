/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    'desktop-nr43q85.tailaed101.ts.net',
    '*.tailaed101.ts.net',
    '*.ts.net',
    '100.99.55.41',
    'localhost',
    '127.0.0.1',
  ],
}

export default nextConfig
