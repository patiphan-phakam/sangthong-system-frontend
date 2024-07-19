const config = {
  backendUrl: process.env.BACKEND_URL || "localhost:4000",
  refreshTokenIntervalInSeconds: 60 * 10 * 1000,
};
export default config;
