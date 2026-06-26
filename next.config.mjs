/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['groq-sdk'],
  },
  // Allow recharts and other client-only modules
  transpilePackages: ['recharts'],
  images: {
    remotePatterns: [],
  },
}

export default nextConfig
