// ค่าทั้งหมดอ่านจาก env ได้ — ไม่ตั้ง = ค่า production เดิม
// เครื่อง dev: ตั้งใน .env.local (ห้าม commit) เช่น BACKEND_URL=http://localhost:4000, NEXTAUTH_URL=http://localhost:3000
const env = (key, fallback) => process.env[key] || fallback;

// service จัดซื้อ/คลัง/การเงิน — เบราว์เซอร์เรียก /svc/<ชื่อ>/... แล้ว Next ส่งต่อให้ (ไม่ต้องเปิด CORS ที่ service)
const SERVICES = {
  purchasing: env("PURCHASING_URL", "http://127.0.0.1:4200"),
  inventory: env("INVENTORY_URL", "http://127.0.0.1:4300"),
  finance: env("FINANCE_URL", "http://127.0.0.1:4400"),
  returns: env("RETURNS_URL", "http://127.0.0.1:4500"),
  master: env("MASTER_URL", "http://127.0.0.1:4600"), // ข้อมูลหลัก: สินค้า หน่วย บาร์โค้ด ราคา ลูกค้า ผู้ขาย
  sales: env("SALES_URL", "http://127.0.0.1:4700"), // ขายหน้าร้าน (POS)
  fleet: env("FLEET_URL", "http://127.0.0.1:4800"), // ระบบรถ
};

const nextConfig = {
  env: {
    BACKEND_URL: env("BACKEND_URL", "https://sangthongadmin.com/public"),
    NEXTAUTH_URL: env("NEXTAUTH_URL", "https://sangthongadmin.com"),
    AUTH_SECRET_KEY: env("AUTH_SECRET_KEY", "secretkeyveryverystrong"),
  },
  async rewrites() {
    return Object.entries(SERVICES).map(([name, base]) => ({
      source: `/svc/${name}/:path*`,
      destination: `${base}/api/${name}/:path*`,
    }));
  },
  webpack: (config) => {
    config.externals = [...config.externals, "jsdom"];
    config.module.rules.push({
      test: /\.node/,
      use: "raw-loader",
    });
    return config;
  },
  reactStrictMode: false,
  output: "standalone",
  images: {
    unoptimized: true,
  },
};
module.exports = nextConfig;
