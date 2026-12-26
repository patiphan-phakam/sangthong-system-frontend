// ส่วนกลางตารางขนส่ง (หน้า hr/transport, hr/my-transport)
import { tr } from "@/app/lib/pif/i18n";
import dayjs from "dayjs";

export const TIERS = ["near", "mid", "far"] as const;
export const TIER_LABEL: Record<string, string> = { near: tr("ใกล้"), mid: tr("กลาง"), far: tr("ไกล") };
export const TIER_COLOR: Record<string, string> = { near: "green", mid: "gold", far: "volcano" };
export const ROLE_LABEL: Record<string, string> = { driver: tr("คนขับ"), helper: tr("เด็กรถ") };
export const WEEKDAYS = [
  { value: 1, label: tr("จ.") },
  { value: 2, label: tr("อ.") },
  { value: 3, label: tr("พ.") },
  { value: 4, label: tr("พฤ.") },
  { value: 5, label: tr("ศ.") },
  { value: 6, label: tr("ส.") },
  { value: 7, label: tr("อา.") },
];
const WD = [tr("อา."), tr("จ."), tr("อ."), tr("พ."), tr("พฤ."), tr("ศ."), tr("ส.")];
export const thDate = (d: string) => `${WD[dayjs(d).day()]} ${dayjs(d).format("DD/MM")}`;

// รอบวิ่งต่อสาย (SRC-0114): ต่อวันในสัปดาห์ — ทุกกี่สัปดาห์ (เริ่มนับจากวันไหน) · อัตโนมัติ/คู่/คนเดียว · รวมเที่ยวกับสายอื่น
export type Crew = "auto" | "pair" | "solo";
export type Run = { wd: number; every: number; start?: string | null; crew: Crew; joinWith?: string | null };
export const CREW_LABEL: Record<Crew, string> = { auto: tr("อัตโนมัติ"), pair: tr("คู่"), solo: tr("คนเดียว") };
export const CREW_HINT: Record<Crew, string> = {
  auto: tr("ระบบเลือกเอง: คนพอ = ไปคู่ (สายไกลก่อน) · คนไม่พอ = แยกไปคนเดียว"),
  pair: tr("ไปคู่เสมอ"),
  solo: tr("ไปคนเดียว (คนขับ)"),
};
export const EVERY_OPTS = [
  { value: 1, label: tr("ทุกสัปดาห์") },
  { value: 2, label: tr("เว้นสัปดาห์") },
  { value: 3, label: tr("ทุก 3 สัปดาห์") },
  { value: 4, label: tr("ทุก 4 สัปดาห์") },
];
export const isoWd = (d: string) => ((dayjs(d).day() + 6) % 7) + 1;
const weekNo = (d: string) => Math.floor((Date.parse(`${d}T00:00:00Z`) / 864e5 + 3) / 7);
export const scheduleOf = (l: any): Run[] =>
  Array.isArray(l?.schedule) && l.schedule.length ? l.schedule : (l?.weekdays || []).map((wd: number) => ({ wd, every: 1, crew: l?.solo ? "solo" : "auto" }));
// รอบที่วิ่งวันนี้ (หรือ null) — ตรงกับฝั่ง server
export const runOn = (l: any, d: string): Run | null => {
  const r = scheduleOf(l).find((x) => x.wd === isoWd(d));
  if (!r) return null;
  if (r.every > 1 && r.start && (((weekNo(d) - weekNo(r.start)) % r.every) + r.every) % r.every !== 0) return null;
  return r;
};
// ข้อความสั้นของรอบ เช่น "พ. เว้นสัปดาห์ · คนเดียว · รวมกับ ภาชี"
export const runText = (r: Run, lineName: (id: string) => string) =>
  [WEEKDAYS[r.wd - 1]?.label, r.every > 1 ? EVERY_OPTS.find((o) => o.value === r.every)?.label || `${tr("ทุก")} ${r.every} ${tr("สัปดาห์")}` : null, CREW_LABEL[r.crew], r.joinWith ? `${tr("รวมกับ")} ${lineName(r.joinWith)}` : null]
    .filter(Boolean)
    .join(" · ");
// วันแรกของ weekday นั้นตั้งแต่วันนี้ (ค่าเริ่มของ "เริ่มนับ" เมื่อเลือกเว้นสัปดาห์)
export const nextWeekday = (wd: number, from = dayjs()) => {
  let d = from.startOf("day");
  while (isoWd(d.format("YYYY-MM-DD")) !== wd) d = d.add(1, "day");
  return d.format("YYYY-MM-DD");
};
