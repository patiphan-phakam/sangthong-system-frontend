/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    BACKEND_URL: "http://localhost:4000",
    NEXTAUTH_URL: "http://localhost:3000",
    AUTH_SECRET_KEY: "secretkeyveryverystrong",
  },
  reactStrictMode: false,
  output: "standalone",
};

module.exports = nextConfig;
