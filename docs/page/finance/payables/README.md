# page/finance/payables — เจ้าหนี้ / จ่ายเงิน

หน้า `app/page/finance/payables/page.tsx` — service `finance` (endpoint ดู backend `services/finance/CLAUDE.md`)

- ใบแจ้งหนี้ค้าง/จ่ายแล้ว กรองผู้ขาย · ติ๊กหลายใบของผู้ขายเดียวกัน → จ่ายเงิน (`PayModal`)
- **ค้นเลข Invoice** (2026-12-20, SRC-0101 B2): ช่องค้นหาข้ามผู้ขาย (`GET /payables?q=`) แล้วติ๊กจ่ายได้ตามปกติ
- ประวัติการจ่าย: หลักฐาน (สลิป/เช็ค/ใบเสร็จ) · **ผู้แทนเซ็นรับเงิน** บนจอ (`app/lib/pif/signature-pad.tsx` → ไฟล์แนบ kind `signature` + ชื่อผู้เซ็น) · **ใบยืนยันการชำระ** `/print/payment-confirm/[id]` (A4 ต้นฉบับ + สำเนา, มีลายเซ็นบนจอถ้าเซ็นแล้ว ไม่งั้นเส้นให้เซ็นบนกระดาษ)
