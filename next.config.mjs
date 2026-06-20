/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Keep the native libSQL client external to the server bundle.
    serverComponentsExternalPackages: ["@libsql/client", "libsql"],
  },
};

export default nextConfig;
