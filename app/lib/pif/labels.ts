// ข้อความไทยและรูปแบบตัวเลข/วันที่ ที่ใช้ร่วมกันในหน้าจัดซื้อ/คลัง/การเงิน
import { tr } from "@/app/lib/pif/i18n";
import dayjs from "dayjs";

export const PO_STATUS: Record<string, { label: string; color: string }> = {
  draft: { label: tr("ร่าง"), color: "default" },
  pending_approval: { label: tr("รออนุมัติ"), color: "orange" },
  approved: { label: tr("อนุมัติแล้ว"), color: "blue" },
  sent: { label: tr("ส่งผู้แทนแล้ว"), color: "geekblue" },
  replied: { label: tr("ผู้แทนแก้กลับมา"), color: "purple" },
  agreed: { label: tr("ตกลงกับผู้แทนแล้ว"), color: "cyan" },
  partially_received: { label: tr("รับบางส่วน"), color: "gold" },
  fully_received: { label: tr("รับครบ"), color: "green" },
  closed: { label: tr("ปิดแล้ว"), color: "default" },
  cancelled: { label: tr("ยกเลิก"), color: "red" },
};

export const PAYABLE_STATUS: Record<string, { label: string; color: string }> = {
  open: { label: tr("ค้างจ่าย"), color: "orange" },
  partial: { label: tr("จ่ายบางส่วน"), color: "gold" },
  paid: { label: tr("จ่ายแล้ว"), color: "green" },
  void: { label: tr("ยกเลิก"), color: "default" },
};

export const PAY_METHOD: Record<string, string> = { cash: tr("เงินสด"), transfer: tr("โอน"), cheque: tr("เช็ค") };
export const PAY_MODE: Record<string, string> = { per_invoice: tr("จ่ายรายใบ"), monthly: tr("รวมจ่ายรายเดือน") };

export const CN_TOPIC: Record<string, string> = {
  supplier_return: tr("คืนสินค้า"),
  rebate: tr("ค่าตอบแทน/รีเบท"),
  promo_claim: tr("เคลมโปรโมชั่น"),
  price_protection: tr("ชดเชยราคา"),
  other: tr("อื่น ๆ"),
};
export const CN_STATUS: Record<string, { label: string; color: string }> = {
  received: { label: tr("ยังไม่ใช้"), color: "blue" },
  partially_used: { label: tr("ใช้บางส่วน"), color: "gold" },
  used: { label: tr("ใช้หมดแล้ว"), color: "green" },
  closed_short: { label: tr("ปิด (ได้น้อยกว่าควร)"), color: "default" },
};

export const COST_METHOD: Record<string, string> = { moving_average: tr("ถัวเฉลี่ยเคลื่อนที่"), fifo: tr("เข้าก่อนออกก่อน (FIFO)"), lot: tr("ตามล็อต") };
export const PERIOD: Record<string, string> = { day: tr("รายวัน"), week: tr("รายสัปดาห์"), month: tr("รายเดือน") };
export const MOVEMENT: Record<string, string> = {
  opening: tr("ยอดตั้งต้น"),
  receive: tr("รับเข้า"),
  claim_receive: tr("รับของเคลม"),
  sale: tr("ขาย"),
  customer_return: tr("ลูกค้าคืน"),
  supplier_return: tr("คืนบริษัท"),
  adjust: tr("ปรับยอด"),
  move: tr("ย้ายที่"),
};
export const STOCK_STATUS: Record<string, string> = { sellable: tr("ขายได้"), hold: tr("พักตรวจ"), awaiting_return: tr("รอส่งคืน"), expired: tr("หมดอายุ") };

export const money = (v: any) =>
  v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const qty = (v: any) => (v === null || v === undefined ? "-" : Number(v).toLocaleString("th-TH", { maximumFractionDigits: 4 }));
export const day = (v: any) => (v ? dayjs(v).format("DD/MM/YYYY") : "-");
export const dateTime = (v: any) => (v ? dayjs(v).format("DD/MM/YYYY HH:mm") : "-");
export const isoDay = (v: any) => (v ? dayjs(v).format("YYYY-MM-DD") : undefined);
