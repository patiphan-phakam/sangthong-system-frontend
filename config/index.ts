const config = {
  backendUrl: process.env.BACKEND_URL || "localhost:4000",
  refreshTokenIntervalInSeconds: 60 * 10,
};
export default config;
