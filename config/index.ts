const config = {
  backendUrl: process.env.BACKEND_URL || "localhost:4000",
  refreshTokenIntervalInSeconds: 60 * 5,
};
export default config;
