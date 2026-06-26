/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['groq-sdk'],
  transpilePackages: ['recharts'],
  images: {
    remotePatterns: [],
  },
}

export default nextConfig