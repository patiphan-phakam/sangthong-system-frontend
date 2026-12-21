// ที่อยู่ API ของหน้าผู้แทน — ใช้ชุดเดียวกัน 2 ทาง:
//   ลิงก์เดิม (token ในลิงก์)         → /svc/purchasing/public/<kind>/<token><rest>
//   ระบบผู้แทน (ล็อกอิน, cookie)      → /svc/partner/rep/x/<repId>/<kind><rest>   (token = "partner:<repId>")
import axios from "axios";

export const PARTNER_PREFIX = "partner:";
export const partnerToken = (repId: string) => PARTNER_PREFIX + repId;
export const isPartner = (token?: string) => !!token && token.startsWith(PARTNER_PREFIX);

export function repUrl(kind: string, token: string, rest = "") {
  if (isPartner(token)) return `/svc/partner/rep/x/${token.slice(PARTNER_PREFIX.length)}/${kind}${rest}`;
  return `/svc/purchasing/public/${kind}/${token}${rest}`;
}

// ระบบผู้แทน: cookie ไปเอง (same-origin) + header x-rep กันเว็บอื่นยิงแทน
export const repApi = axios.create();
repApi.interceptors.request.use((c) => {
  if (String(c.url || "").startsWith("/svc/partner/rep")) c.headers.set("x-rep", "1");
  return c;
});

// API ฝั่งผู้แทนของ service partner (ล็อกอิน หน้าแรก ประกาศ)
export const partnerApi = axios.create({ baseURL: "/svc/partner/rep", headers: { "x-rep": "1" } });
