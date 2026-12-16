"use client";
// ของใช้ร่วมของหน้า "ข้อมูลหลัก" (service master-data): ข้อมูลอ้างอิง, ป้ายหน่วย, บาร์โค้ด EAN-13 (SVG), ค้นลูกค้า
import { tr } from "@/app/lib/pif/i18n";
import { Select, Tag } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";

export interface Ref {
  id: string;
  code: string;
  nameTh?: string;
  nameEn?: string;
  name?: string;
  sort?: number;
  priceIncludesVat?: boolean;
  active?: boolean;
}

// ข้อมูลอ้างอิงหลายชุดในครั้งเดียว: useRefs(["uom", "price-level"]) → { uom: [...], "price-level": [...] }
export function useRefs(kinds: string[]) {
  const api = usePif();
  const key = kinds.join(",");
  const [data, setData] = useState<Record<string, Ref[]>>({});
  useEffect(() => {
    if (!api.ready) return;
    Promise.all(kinds.map((k) => api.master.get(`/ref/${k}`).then((r) => [k, r.data] as const).catch(() => [k, []] as const))).then((rows) => setData(Object.fromEntries(rows)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, key]);
  return data;
}

export const refLabel = (r?: Ref | null) => (r ? r.nameTh || r.name || r.code : "-");

export const PRODUCT_STATUS: Record<string, { label: string; color: string }> = {
  active: { label: tr("ใช้งาน"), color: "green" },
  inactive: { label: tr("พักใช้"), color: "orange" },
  discontinued: { label: tr("เลิกขาย"), color: "default" },
};

// การขายของสินค้า (spec sales-promo 4B): ของแถมเท่านั้น = เข้าบิลเป็นบรรทัดของแถมราคา 0 · ไม่ขาย = ของรางวัล
export const SALE_MODE: Record<string, { label: string; color: string; hint: string }> = {
  normal: { label: tr("ขายปกติ"), color: "default", hint: tr("ขายตามราคา และใช้เป็นของแถมได้") },
  freebie_only: { label: tr("ของแถมเท่านั้น"), color: "magenta", hint: tr("เข้าบิลได้เฉพาะเป็นของแถม ราคา 0 ตัดสต๊อกปกติ") },
  not_for_sale: { label: tr("ไม่ขาย (ของรางวัล)"), color: "purple", hint: tr("ไม่เข้าบิลขาย — รอระบบแลกแต้ม") },
};
export const saleModeOptions = () => Object.entries(SALE_MODE).map(([k, s]) => ({ value: k, label: s.label, title: s.hint }));

export const ALERT_KIND: Record<string, { label: string; color: string }> = {
  below_cost: { label: tr("ต่ำกว่าทุน"), color: "red" },
  special_above_level: { label: tr("ราคาพิเศษแพงกว่าราคาปกติ"), color: "orange" },
};

export const PRICE_SOURCE: Record<string, string> = {
  CUSTOMER_SPECIAL: tr("ราคาพิเศษลูกค้า"),
  LEVEL: tr("ราคาระดับ"),
  COMPUTED: tr("คูณจากหน่วยเล็ก"),
};

export const fmtMoney = (v: any) => (v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const fmtQty = (v: any) => (v === null || v === undefined ? "-" : Number(v).toLocaleString("th-TH", { maximumFractionDigits: 4 }));

// "แพ็ค = 6 ขวด" / "หน่วยฐาน"
export function unitRule(u: any, units: any[]) {
  if (u.isBase) return tr("หน่วยฐาน");
  const parent = units.find((x) => x.id === u.containsUnitId);
  return `= ${fmtQty(u.containsQty)} ${parent?.uom?.nameTh || ""}`;
}

export function UnitTags({ units }: { units: any[] }) {
  const base = units.find((u) => u.isBase);
  return (
    <>
      {units.map((u) => (
        <Tag key={u.id} color={u.isBase ? "blue" : u.status === "active" ? undefined : "default"} style={{ marginBottom: 2 }}>
          {u.uom?.nameTh}
          {!u.isBase && base ? ` ×${fmtQty(u.factorToBase)}` : ""}
        </Tag>
      ))}
    </>
  );
}

// ค้นลูกค้าจาก master-data
export function CustomerPicker({ value, onChange, style, placeholder }: { value?: string; onChange?: (id: string, row?: any) => void; style?: React.CSSProperties; placeholder?: string }) {
  const api = usePif();
  const [q, setQ] = useState("");
  const list = useLoad<{ rows: any[] }>(() => (api.ready ? api.master.get("/customers", { params: { q, take: 30 } }) : null), [api, q]);
  const rows = list.data?.rows || [];
  return (
    <Select
      showSearch
      allowClear
      value={value}
      style={style}
      placeholder={placeholder || tr("ค้นลูกค้า: รหัส / ชื่อ / เลขภาษี / เบอร์")}
      filterOption={false}
      onSearch={setQ}
      loading={list.loading}
      onChange={(v) => onChange?.(v, rows.find((r) => r.id === v))}
      options={rows.map((c) => ({ value: c.id, label: `${c.code} · ${c.displayName}${c.priceLevel ? ` (${c.priceLevel.code})` : ""}` }))}
    />
  );
}

// ค้นสินค้าจาก master-data (ชื่อสะกดผิดได้ / รหัส / บาร์โค้ด)
export function MasterProductPicker({ value, onChange, style }: { value?: string; onChange?: (id: string, row?: any) => void; style?: React.CSSProperties }) {
  const api = usePif();
  const [q, setQ] = useState("");
  const list = useLoad<{ rows: any[] }>(() => (api.ready ? api.master.get("/products", { params: { q, take: 30 } }) : null), [api, q]);
  const rows = list.data?.rows || [];
  return (
    <Select
      showSearch
      allowClear
      value={value}
      style={style}
      placeholder={tr("ค้นสินค้า: ชื่อ / รหัส / บาร์โค้ด")}
      filterOption={false}
      onSearch={setQ}
      loading={list.loading}
      onChange={(v) => onChange?.(v, rows.find((r) => r.id === v))}
      options={rows.map((p) => ({ value: p.id, label: `${p.code}${p.legacyCode ? ` (${p.legacyCode})` : ""} · ${p.nameTh}` }))}
    />
  );
}

// ---------- บาร์โค้ด EAN-13 แบบ SVG (ไม่ใช้ไลบรารี) ----------
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

export function isEan13(code: string) {
  if (!/^\d{13}$/.test(code)) return false;
  const d = code.split("").map(Number);
  const sum = d.slice(0, 12).reduce((s, x, i) => s + x * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === d[12];
}

function ean13Bits(code: string) {
  const d = code.split("").map(Number);
  const par = PARITY[d[0]];
  let bits = "101";
  for (let i = 1; i <= 6; i++) bits += (par[i - 1] === "L" ? L : G)[d[i]];
  bits += "01010";
  for (let i = 7; i <= 12; i++) bits += R[d[i]];
  return bits + "101";
}

// module = ความกว้างแท่ง 1 ช่อง (px); guard bars ยาวลงมากว่าแท่งข้อมูล
export function Ean13({ code, module = 2, height = 60 }: { code: string; module?: number; height?: number }) {
  const bits = useMemo(() => ean13Bits(code), [code]);
  const quiet = 11;
  const width = (bits.length + quiet * 2) * module;
  const font = module * 7;
  const guard = (i: number) => i < 3 || (i >= 45 && i < 50) || i >= 92;
  return (
    <svg width={width} height={height + font} viewBox={`0 0 ${width} ${height + font}`} xmlns="http://www.w3.org/2000/svg">
      <rect width={width} height={height + font} fill="#fff" />
      {bits.split("").map((b, i) =>
        b === "1" ? <rect key={i} x={(quiet + i) * module} y={0} width={module} height={guard(i) ? height + font / 2 : height} fill="#000" /> : null
      )}
      <text x={(quiet - 7) * module} y={height + font} fontSize={font} fontFamily="monospace">{code[0]}</text>
      <text x={(quiet + 3 + 21) * module} y={height + font} fontSize={font} fontFamily="monospace" textAnchor="middle">{code.slice(1, 7)}</text>
      <text x={(quiet + 50 + 21) * module} y={height + font} fontSize={font} fontFamily="monospace" textAnchor="middle">{code.slice(7)}</text>
    </svg>
  );
}
