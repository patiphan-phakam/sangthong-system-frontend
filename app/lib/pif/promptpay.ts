// QR พร้อมเพย์ (Thai QR Payment / EMVCo) — สร้าง payload จากพร้อมเพย์ของร้าน + ยอด ไม่เรียกธนาคาร (ร้านตรวจเงินเข้าเองแล้วกรอกเลขอ้างอิง)
// id: เบอร์มือถือ 10 หลัก / เลข 13 หลัก / e-Wallet 15 หลัก (ตัวเลขล้วน — backend ตรวจรูปแบบตอนตั้งค่าแล้ว)
const f = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;

// CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) ตามมาตรฐาน EMVCo
export function crc16(s: string) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function promptPayPayload(id: string, amount?: number | null): string | null {
  const d = String(id || "").replace(/\D/g, "");
  let target: string;
  if (d.length === 10) target = f("01", ("0066" + d.slice(1)).padStart(13, "0"));
  else if (d.length === 13) target = f("02", d);
  else if (d.length === 15) target = f("03", d);
  else return null;
  const amt = amount && amount > 0 ? f("54", amount.toFixed(2)) : "";
  const body = f("00", "01") + f("01", amt ? "12" : "11") + f("29", f("00", "A000000677010111") + target) + f("53", "764") + amt + f("58", "TH") + "6304";
  return body + crc16(body);
}
