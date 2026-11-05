// ข้อความไทยและรูปแบบตัวเลข/วันที่ ที่ใช้ร่วมกันในหน้าจัดซื้อ/คลัง/การเงิน
import dayjs from "dayjs";

export const PO_STATUS: Record<string, { label: string; color: string }> = {
  draft: { label: "ร่าง", color: "default" },
  pending_approval: { label: "รออนุมัติ", color: "orange" },
  approved: { label: "อนุมัติแล้ว", color: "blue" },
  sent: { label: "ส่งผู้แทนแล้ว", color: "geekblue" },
  replied: { label: "ผู้แทนแก้กลับมา", color: "purple" },
  agreed: { label: "ตกลงกับผู้แทนแล้ว", color: "cyan" },
  partially_received: { label: "รับบางส่วน", color: "gold" },
  fully_received: { label: "รับครบ", color: "green" },
  closed: { label: "ปิดแล้ว", color: "default" },
  cancelled: { label: "ยกเลิก", color: "red" },
};

export const PAYABLE_STATUS: Record<string, { label: string; color: string }> = {
  open: { label: "ค้างจ่าย", color: "orange" },
  partial: { label: "จ่ายบางส่วน", color: "gold" },
  paid: { label: "จ่ายแล้ว", color: "green" },
  void: { label: "ยกเลิก", color: "default" },
};

export const PAY_METHOD: Record<string, string> = { cash: "เงินสด", transfer: "โอน", cheque: "เช็ค" };
export const PAY_MODE: Record<string, string> = { per_invoice: "จ่ายรายใบ", monthly: "รวมจ่ายรายเดือน" };

export const CN_TOPIC: Record<string, string> = {
  supplier_return: "คืนสินค้า",
  rebate: "ค่าตอบแทน/รีเบท",
  promo_claim: "เคลมโปรโมชั่น",
  price_protection: "ชดเชยราคา",
  other: "อื่น ๆ",
};
export const CN_STATUS: Record<string, { label: string; color: string }> = {
  received: { label: "ยังไม่ใช้", color: "blue" },
  partially_used: { label: "ใช้บางส่วน", color: "gold" },
  used: { label: "ใช้หมดแล้ว", color: "green" },
  closed_short: { label: "ปิด (ได้น้อยกว่าควร)", color: "default" },
};

export const COST_METHOD: Record<string, string> = { moving_average: "ถัวเฉลี่ยเคลื่อนที่", fifo: "เข้าก่อนออกก่อน (FIFO)", lot: "ตามล็อต" };
export const PERIOD: Record<string, string> = { day: "รายวัน", week: "รายสัปดาห์", month: "รายเดือน" };
export const MOVEMENT: Record<string, string> = {
  opening: "ยอดตั้งต้น",
  receive: "รับเข้า",
  claim_receive: "รับของเคลม",
  sale: "ขาย",
  customer_return: "ลูกค้าคืน",
  supplier_return: "คืนบริษัท",
  adjust: "ปรับยอด",
  move: "ย้ายที่",
};
export const STOCK_STATUS: Record<string, string> = { sellable: "ขายได้", hold: "พักตรวจ", awaiting_return: "รอส่งคืน", expired: "หมดอายุ" };

export const money = (v: any) =>
  v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const qty = (v: any) => (v === null || v === undefined ? "-" : Number(v).toLocaleString("th-TH", { maximumFractionDigits: 4 }));
export const day = (v: any) => (v ? dayjs(v).format("DD/MM/YYYY") : "-");
export const dateTime = (v: any) => (v ? dayjs(v).format("DD/MM/YYYY HH:mm") : "-");
export const isoDay = (v: any) => (v ? dayjs(v).format("YYYY-MM-DD") : undefined);
