// ระบบ 2 ภาษา (ไทย / อังกฤษ) ของหน้าจัดซื้อ คลัง การเงิน คืนสินค้า และลิงก์ผู้แทน
// tr("ข้อความไทย", ...ค่า) → ข้อความตามภาษาที่เลือก; {0} {1} … = ค่าที่ส่งมา; ยังไม่มีคำแปล = แสดงภาษาไทย
// ภาษาเก็บใน localStorage ต่อเครื่อง; สลับภาษา = โหลดหน้าใหม่ (ค่าคงที่ระดับไฟล์ถูกคำนวณใหม่ด้วย)
// เพิ่มข้อความใหม่: เขียน tr("…") แล้วรัน `node scripts/i18n-wrap.mjs --extract-only app config` เพื่อเพิ่มคำลง i18n-en.json แล้วใส่คำแปล
import en from "./i18n-en.json";

export type Lang = "th" | "en";
const KEY = "sangthong.lang";

let current: Lang = "th";
if (typeof window !== "undefined") {
  try {
    if (window.localStorage.getItem(KEY) === "en") current = "en";
  } catch {
    /* โหมดส่วนตัว / ปิด storage — ใช้ภาษาไทย */
  }
}

export const getLang = (): Lang => current;

export function setLang(l: Lang) {
  try {
    window.localStorage.setItem(KEY, l);
  } catch {
    /* ไม่มี storage — เปลี่ยนได้แค่หน้านี้ */
  }
  window.location.reload();
}

const dict = en as Record<string, string>;

export function tr(th: string, ...args: unknown[]): string {
  const s = current === "en" ? dict[th] || th : th;
  return args.length ? s.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? "")) : s;
}

// ข้อความจาก API (ข้อความผิดพลาดของ backend เป็นภาษาไทย) — แปลเมื่อมีในพจนานุกรม
// ข้อความที่ประกอบจากชื่อช่อง (common/http ของ backend) แปลตามรูปแบบ; ไม่ตรงรูปแบบ = แสดงตามที่ได้
const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^(.+) ต้องกรอก$/, (m) => `${trOne(m[1])} is required`],
  [/^(.+) ต้องเป็นตัวเลข$/, (m) => `${trOne(m[1])} must be a number`],
  [/^(.+) ต้องเป็น YYYY-MM-DD$/, (m) => `${trOne(m[1])} must be YYYY-MM-DD`],
  [/^(.+) ไม่ถูกต้อง$/, (m) => `${trOne(m[1])} is invalid`],
  [/^(.+) ต้องไม่น้อยกว่า (.+)$/, (m) => `${trOne(m[1])} must be at least ${m[2]}`],
  [/^(.+) ต้องไม่เกิน (.+)$/, (m) => `${trOne(m[1])} must not exceed ${m[2]}`],
  [/^รายการ (\d+)(.*)$/, (m) => `Item ${m[1]}${trOne(m[2].trim()) ? " " + trOne(m[2].trim()) : ""}`],
  [/^([^:]+): (.+)$/, (m) => `${trOne(m[1])}: ${trOne(m[2])}`],
];
function trOne(s: string): string {
  if (current !== "en" || !s) return s;
  if (dict[s]) return dict[s];
  for (const [re, f] of PATTERNS) {
    const m = s.match(re);
    if (m) return f(m);
  }
  return s;
}
export const trMsg = (m: unknown): string => (typeof m === "string" ? trOne(m) : Array.isArray(m) ? m.map((x) => trOne(String(x))).join(", ") : String(m ?? ""));
