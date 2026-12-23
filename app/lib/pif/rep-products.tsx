"use client";
// ส่วนแสดงข้อเสนอสินค้าใหม่ของผู้แทน ใช้ร่วมกันระหว่างหน้าผู้แทน (/partner/products) และหน้าร้าน (/page/partner/product-proposals)
import { tr } from "@/app/lib/pif/i18n";
import { FilePdfOutlined } from "@ant-design/icons";
import { Image } from "antd";
import { BRAND, Tone } from "@/app/partner/ui";

export const PP_STATUS: Record<string, [string, Tone]> = {
  submitted: [tr("รอร้านตรวจ"), "blue"],
  needs_change: [tr("ร้านขอให้แก้"), "orange"],
  approved: [tr("ร้านรับแล้ว"), "teal"],
  rejected: [tr("ร้านไม่รับ"), "red"],
  withdrawn: [tr("ถอนแล้ว"), "gray"],
};
export const DRUG_CLASS = [
  { value: "household", label: tr("ยาสามัญประจำบ้าน") },
  { value: "dangerous", label: tr("ยาอันตราย") },
  { value: "special_control", label: tr("ยาควบคุมพิเศษ") },
  { value: "psychotropic", label: tr("วัตถุออกฤทธิ์ฯ") },
  { value: "narcotic", label: tr("ยาเสพติดให้โทษ") },
  { value: "not_drug", label: tr("ไม่ใช่ยา (อาหารเสริม/เวชสำอาง/อุปกรณ์)") },
];
export const money = (v: any) => (v === null || v === undefined ? "-" : Number(v).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

// รูป/ไฟล์ของข้อเสนอ (รูป = ภาพย่อ, PDF = ปุ่มเปิด)
export function FileStrip({ files, url, size = 72 }: { files: any[]; url: (id: string) => string; size?: number }) {
  if (!files?.length) return null;
  return (
    <Image.PreviewGroup>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {files.map((f) => f.contentType === "application/pdf" ? (
          <a key={f.id} href={url(f.id)} target="_blank" rel="noreferrer" style={{ width: size, height: size, borderRadius: 10, border: "1px solid #e6ecea", display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, fontSize: 11, color: BRAND.ink, padding: 4, textAlign: "center", overflow: "hidden" }}>
            <FilePdfOutlined style={{ fontSize: 22, color: "#c4302b" }} />
            <span style={{ width: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.filename}</span>
          </a>
        ) : <Image key={f.id} src={url(f.id)} width={size} height={size} style={{ objectFit: "cover", borderRadius: 10 }} alt={f.filename} />)}
      </div>
    </Image.PreviewGroup>
  );
}

// สรุปหน่วย: 1 กล่อง = 10 แผง · 1 แผง = 10 เม็ด
export const unitChain = (units: any[]) => units.slice(1).map((u, i) => `1 ${u.name} = ${u.qty} ${units[i].name}`).join(" · ") || units[0]?.name;

