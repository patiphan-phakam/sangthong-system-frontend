"use client";
// ของใช้ร่วมของหน้าขายหน้าร้าน (service sales) — เครื่องขายที่เลือกเก็บในเบราว์เซอร์ (แต่ละเครื่องเลือกครั้งเดียว)
import { tr } from "@/app/lib/pif/i18n";
import { Tag } from "antd";
import { useEffect, useState } from "react";

export const TERMINAL_KEY = "pos.terminalId";

export function useTerminalId(): [string | null, (id: string) => void] {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => setId(localStorage.getItem(TERMINAL_KEY)), []);
  return [
    id,
    (v: string) => {
      localStorage.setItem(TERMINAL_KEY, v);
      setId(v);
    },
  ];
}

export const baht = (v: any) => Number(v || 0).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const VAT_MODE: Record<string, string> = { inclusive: tr("VAT ใน"), exclusive: tr("VAT นอก"), none: tr("ไม่มี VAT") };

export const SALE_STATUS: Record<string, { label: string; color: string }> = {
  held: { label: tr("พักบิล"), color: "gold" },
  paid: { label: tr("ชำระแล้ว"), color: "green" },
  voided: { label: tr("ยกเลิก"), color: "red" },
};

export const SaleStatusTag = ({ s }: { s: string }) => <Tag color={SALE_STATUS[s]?.color}>{SALE_STATUS[s]?.label || s}</Tag>;

export const PAY_KIND: Record<string, string> = { cash: tr("เงินสด"), transfer: tr("โอน"), qr: "QR", card: tr("บัตร"), ewallet: "e-Wallet", other: tr("อื่น ๆ") };

export const DOC_TOKEN_HELP: [string, string][] = [
  ["{BRANCH}", tr("รหัสสาขา")],
  ["{TERMINAL}", tr("รหัสเครื่อง")],
  ["{YYYY}", tr("ปี ค.ศ. 4 หลัก")],
  ["{YY}", tr("ปี ค.ศ. 2 หลัก")],
  ["{BBBB}", tr("ปี พ.ศ. 4 หลัก")],
  ["{BB}", tr("ปี พ.ศ. 2 หลัก")],
  ["{MM}", tr("เดือน")],
  ["{DD}", tr("วัน")],
  ["{SEQ:5}", tr("เลขรัน (5 = จำนวนหลัก)")],
];

export const SEQ_SCOPE: Record<string, string> = { branch: tr("รันเดียวทั้งสาขา"), terminal: tr("แยกรันต่อเครื่อง") };
export const SEQ_RESET: Record<string, string> = { never: tr("ไม่รีเซ็ต"), year: tr("รีเซ็ตทุกปี"), month: tr("รีเซ็ตทุกเดือน"), day: tr("รีเซ็ตทุกวัน") };
