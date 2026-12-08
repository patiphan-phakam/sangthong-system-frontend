"use client";
// กราฟแท่งรายเดือน (SVG ไม่ใช้ library) — ส่วนสีส้ม = ยอดของสินค้าที่มีโปรเดือนนั้น, เส้นประ = ยอดปกติของสินค้าเหล่านั้น
import { getLang, tr } from "@/app/lib/pif/i18n";
import { Tooltip } from "antd";

export interface MonthBar {
  month: string;
  total: number;
  promo?: number; // ส่วนของสินค้าที่มีโปร (ทับด้านล่างของแท่ง)
  normal?: number; // ยอดปกติของสินค้าที่มีโปร (เส้นประ)
  tone?: "before" | "during" | "after";
  tip?: string;
}

const TH_MONTH = [tr("ม.ค."), tr("ก.พ."), tr("มี.ค."), tr("เม.ย."), tr("พ.ค."), tr("มิ.ย."), tr("ก.ค."), tr("ส.ค."), tr("ก.ย."), tr("ต.ค."), tr("พ.ย."), tr("ธ.ค.")];
export const monthLabel = (m: string) => `${TH_MONTH[Number(m.slice(5, 7)) - 1]} ${String(Number(m.slice(0, 4)) + (getLang() === "en" ? 0 : 543)).slice(2)}`;
const money = (v: number) => Number(v || 0).toLocaleString("th-TH", { maximumFractionDigits: 0 });

export function MonthBars({ data, height = 220, line }: { data: MonthBar[]; height?: number; line?: { value: number; label: string } }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.total, d.normal || 0)), line?.value || 0);
  const H = height - 34;
  const w = 100 / Math.max(1, data.length);
  const y = (v: number) => H - (v / max) * H;
  const color = (d: MonthBar) => (d.tone === "during" ? "#fa8c16" : d.tone === "after" ? "#8c8c8c" : "#00a191");
  return (
    <div style={{ position: "relative", width: "100%", height }}>
      <svg width="100%" height={H} preserveAspectRatio="none" viewBox={`0 0 100 ${H}`} style={{ display: "block", overflow: "visible" }}>
        {line && <line x1={0} x2={100} y1={y(line.value)} y2={y(line.value)} stroke="#595959" strokeWidth={0.4} strokeDasharray="1.5 1" vectorEffect="non-scaling-stroke" />}
        {data.map((d, i) => {
          const x = i * w + w * 0.15, bw = w * 0.7;
          return (
            <g key={d.month}>
              <rect x={x} y={y(d.total)} width={bw} height={H - y(d.total)} fill={color(d)} opacity={d.tone ? 0.85 : 0.35} />
              {!!d.promo && <rect x={x} y={y(d.promo)} width={bw} height={H - y(d.promo)} fill="#fa8c16" opacity={0.9} />}
              {!!d.normal && <line x1={x} x2={x + bw} y1={y(d.normal)} y2={y(d.normal)} stroke="#262626" strokeWidth={1.5} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />}
            </g>
          );
        })}
      </svg>
      {/* ชั้น tooltip + ป้ายเดือน (HTML ให้ตัวอักษรไม่ถูกยืด) */}
      <div style={{ position: "absolute", inset: 0, display: "flex" }}>
        {data.map((d) => (
          <Tooltip key={d.month} title={<div>{monthLabel(d.month)}: {money(d.total)}{" "}{tr("บาท")}{d.promo ? <div>{tr("สินค้าที่มีโปร")}{" "}{money(d.promo)}{d.normal ? tr(" (ปกติ ~{0})", money(d.normal)) : ""}</div> : null}{d.tip ? <div>{d.tip}</div> : null}</div>}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", cursor: "default" }}>
              <div style={{ fontSize: 10, color: "#8c8c8c", whiteSpace: "nowrap", height: 30, paddingTop: 4 }}>{monthLabel(d.month)}</div>
            </div>
          </Tooltip>
        ))}
      </div>
      {line && <div style={{ position: "absolute", right: 0, top: Math.max(0, y(line.value) - 16), fontSize: 11, color: "#595959" }}>{line.label}</div>}
    </div>
  );
}
