// สูตรจำนวนสั่งของหน้าจุดสั่งซื้อ / หน้าสร้าง PO (จำนวนเป็นหน่วยซื้อ) — ตัวเลขคิดจาก API GET /reorder
import { tr } from "@/app/lib/pif/i18n";

export type QtyMode = "cover" | "last";
export const QTY_MODES: { value: QtyMode; label: string; short: string; tip: string }[] = [
  { value: "cover", label: tr("ให้พอขายตามที่ตั้ง"), short: tr("แนะนำ"), tip: tr("ขาย/เดือน × เดือนที่ให้พอขาย − สต๊อกที่มี ปัดขึ้นเป็นหน่วยซื้อ") },
  { value: "last", label: tr("จำนวนซื้อล่าสุด"), short: tr("ล่าสุด"), tip: tr("สินค้าที่ควรสั่ง ใช้จำนวนเท่ากับที่สั่งครั้งล่าสุด (ยังไม่เคยสั่งในระบบ = ใช้จำนวนแนะนำ)") },
];

// 0 = สต๊อกที่มีพอขายแล้ว ไม่แนะนำให้สั่ง (ทุกสูตร)
export function suggestOf(r: any, mode: QtyMode): number {
  if (!r.suggestedUnits) return 0;
  return mode === "last" ? r.lastBuy?.units || r.suggestedUnits : r.suggestedUnits;
}

const KEY = "pif.reorder.qtyMode";
export function loadQtyMode(): QtyMode {
  try {
    const v = window.localStorage.getItem(KEY) as QtyMode;
    return QTY_MODES.some((m) => m.value === v) ? v : "cover";
  } catch {
    return "cover";
  }
}
export function saveQtyMode(m: QtyMode) {
  try {
    window.localStorage.setItem(KEY, m);
  } catch {
    /* ไม่มี storage */
  }
}

// ราคาซื้อล่าสุดต่อหน่วยซื้อ
export const lastPriceOf = (r: any): number => (r.lastPrice ? Math.round(r.lastPrice.perBase * (r.purchaseUnit?.num || 1) * 100) / 100 : 0);

// พอขายกี่เดือน = (สต๊อกที่มี + จำนวนสั่ง) ÷ ขายเฉลี่ย/เดือน — ไม่นับค้างรับ (spec 3.7, ผู้ใช้ย้ำ 2026-12-11); extraBase = บวกเพิ่มเป็นหน่วยย่อย เช่น ค้างรับ
export function monthsOfSupply(r: any, units = 0, extraBase = 0): number | null {
  if (!r.avgMonthly) return null;
  return Math.round(((r.sellable + extraBase + units * (r.purchaseUnit?.num || 1)) / r.avgMonthly) * 10) / 10;
}

// วันที่ซื้อล่าสุด: รับของผ่าน PO ในระบบ → ไม่มีใช้วันที่จากข้อมูล MemberSoft
export const lastBoughtAt = (r: any): string | null => r.lastBuy?.at || r.lastPrice?.at || null;

export const OUT_COLOR = "#cf1322";
// ชื่อ + สีของระดับสต๊อก (ระดับเตือนตั้งเองได้ — config มาจาก GET /reorder)
export function levelOf(r: any, config: any): { label: string; color: string; warn: boolean } {
  if (r.status === "out") return { label: tr("สินค้าหมด"), color: OUT_COLOR, warn: true };
  if (r.status?.startsWith("low:")) {
    const l = config?.levels?.[Number(r.status.slice(4))];
    return { label: l?.name || tr("ใกล้หมด"), color: l?.color || "#fa8c16", warn: true };
  }
  if (r.status === "over") return { label: tr("ของเยอะ (>90 วัน)"), color: "#595959", warn: false };
  if (r.status === "no_sales") return { label: tr("ไม่มียอดขาย 6 เดือน"), color: "#8c8c8c", warn: false };
  return { label: tr("สต๊อกปกติ"), color: "#237804", warn: false };
}

// แนวโน้ม: เทียบปีก่อน (กฎเดิม) — ไม่มียอดปีก่อนใช้ 3 เดือนล่าสุดเทียบ 3 เดือนก่อนหน้า
export function trendOf(r: any): { text: string; color: string; tip: string } | null {
  const yoy = r.trendPct !== null && r.trendPct !== undefined;
  const pct = yoy ? r.trendPct : r.recentPct;
  if (pct === null || pct === undefined) return null;
  const name = pct >= 10 ? tr("เติบโต") : pct <= -10 ? tr("ลดลง") : tr("คงที่");
  return {
    text: `${name} (${pct > 0 ? "+" : ""}${pct}%)`,
    color: pct >= 10 ? "#237804" : pct <= -10 ? "#ad6800" : "#595959",
    tip: yoy ? tr("3 เดือนล่าสุด เทียบช่วงเดียวกันปีก่อน") : tr("3 เดือนล่าสุด เทียบ 3 เดือนก่อนหน้า (ไม่มียอดปีก่อน)"),
  };
}

export function downloadCsv(name: string, rows: (string | number | null | undefined)[][]) {
  const cell = (v: any) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (typeof v === "string" && /^[=+\-@]/.test(s)) s = `'${s}`; // กัน Excel ตีความเป็นสูตร
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const url = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
