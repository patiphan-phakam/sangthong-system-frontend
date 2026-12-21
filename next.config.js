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
  notify: env("NOTIFY_URL", "http://127.0.0.1:4900"), // แจ้งเตือนกลาง (กระดิ่งบนแถบด้านบน)
  hr: env("HR_URL", "http://127.0.0.1:5100"), // HR: ลงเวลา
  partner: env("PARTNER_URL", "http://127.0.0.1:5200"), // ระบบผู้แทน (หน้า /partner + จัดการบัญชีผู้แทน)
};

const nextConfig = {
  env: {
    BACKEND_URL: env("BACKEND_URL", "https://sangthongadmin.com/public"),
    NEXTAUTH_URL: env("NEXTAUTH_URL", "https://sangthongadmin.com"),
    AUTH_SECRET_KEY: env("AUTH_SECRET_KEY", "secretkeyveryverystrong"),
    // เว็บผู้แทน (โดเมนแยก) — ใช้ทำลิงก์ตั้งรหัสผ่านที่ร้านส่งให้ผู้แทน · UAT: https://uat-rep.sangthongadmin.com
    REP_PORTAL_URL: env("REP_PORTAL_URL", "https://rep.sangthongadmin.com"),
  },
  // เมนู Car Management เดิมถูกแทนด้วย "ระบบรถ" (2026-12-15) — ลิงก์/บุ๊กมาร์กเดิมพาไปหน้าใหม่
  // ไฟล์ app/page/car-management/* ยังเก็บไว้ (services/common ถูกหน้าคนขับ/โครง/ขึ้นรถ import ใช้)
  async redirects() {
    return [
      { source: "/page/car-management", destination: "/page/fleet/overview", permanent: false },
      { source: "/page/car-management/car-dashboard", destination: "/page/fleet/overview", permanent: false },
      { source: "/page/car-management/cars", destination: "/page/fleet/vehicles", permanent: false },
      { source: "/page/car-management/cars-activity", destination: "/page/fleet/settings", permanent: false },
      { source: "/page/car-management/cars-activity-log", destination: "/page/fleet/vehicles", permanent: false },
    ];
  },
  async rewrites() {
    // โดเมนเว็บผู้แทน (rep.* / uat-rep.*): หน้าแรกและทุก path = หน้า /partner/* (ที่อยู่สั้น เช่น rep.sangthongadmin.com/login)
    // ไม่แตะ /partner/*, /_next/* และไฟล์ที่มีจุด (รูป/ไอคอน) · โดเมนหลักยังเข้า /partner ได้เหมือนเดิม
    // โดเมนผู้แทนเข้าได้แค่ /svc/partner/* — หน้าพนักงาน (/page/*), login พนักงาน (/api/*) และ /svc/<อื่น> = 404
    const repHost = [{ type: "host", value: "(?:uat-)?rep\\..+" }];
    return {
      beforeFiles: [
        // ช่อง /internal/ ของทุก service ไว้คุยกันเองในเครื่อง — ไม่เปิดผ่านหน้าเว็บ (nginx ก็ปิดอีกชั้น)
        { source: "/svc/:svc/internal/:path*", destination: "/partner/_not-found" },
        { source: "/", has: repHost, destination: "/partner" },
        { source: "/:p(page|api)/:path*", has: repHost, destination: "/partner/_not-found" },
        { source: "/svc/:svc((?!partner/)[^/]+)/:path*", has: repHost, destination: "/partner/_not-found" },
        { source: "/:path((?!partner(?:/|$)|_next/|svc/|api/|page/)[^.]*)", has: repHost, destination: "/partner/:path" },
      ],
      afterFiles: Object.entries(SERVICES).map(([name, base]) => ({
        source: `/svc/${name}/:path*`,
        destination: `${base}/api/${name}/:path*`,
      })),
    };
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
