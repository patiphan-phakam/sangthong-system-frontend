# Page: /page/bill-mobile

Path: `app/page/bill-mobile`

หน้า list บิลสำหรับพนักงานใช้งานบนมือถือ — filter ด้วยช่วงเวลา, เลขที่บิล, รหัสลูกค้า, ชื่อร้านค้า, ประเภทการจัดส่ง, สถานะบิล (filter ล่าสุดเก็บใน `localStorage` key `search-form`)

## สแกนบาร์โค้ดเลขที่บิลด้วยกล้อง

ช่อง "เลขที่บิล" ใน [`components/bill-filter.tsx`](../../../app/page/bill-mobile/components/bill-filter.tsx) มีไอคอนกล้องต่อท้าย กดแล้วเปิด modal [`components/barcode-scanner-modal.tsx`](../../../app/page/bill-mobile/components/barcode-scanner-modal.tsx) ที่เปิดกล้องหลังผ่านหน้าเว็บ

- ใช้ไลบรารี `@zxing/browser` + `@zxing/library` (ไม่ใช้ `BarcodeDetector` ของเบราว์เซอร์เพราะ iOS Safari ไม่รองรับ)
- **ล็อกเวอร์ชันไว้ที่ `@zxing/browser@0.1.5` + `@zxing/library@0.21.3` ห้ามอัปเกรด** — `@zxing/library` ตั้งแต่ 0.22.0 ขึ้นไปกำหนด `engines.node >= 24` แต่ `Dockerfile` ใช้ `node:20-alpine` → `yarn --frozen-lockfile` ใน docker build จะ fail ("The engine node is incompatible") ถ้าจะอัปเกรดต้องเปลี่ยน base image เป็น Node 24 ก่อน
- บาร์โค้ดบนบิลเป็น **Code 39** (มี `*` ครอบหัวท้าย เช่น `*EX540858211*`) — โค้ดตัด `*` ออกให้ ถ้ามี; เปิด CODE_128 / EAN_13 / QR ไว้ด้วย
- สแกนได้แล้ว → ปิดกล้อง, ใส่ค่าลงช่อง `billId` ให้อัตโนมัติ — **ไม่ค้นหาเอง** ผู้ใช้กดปุ่ม "ค้นหา" อีกที
- กล้องใช้ได้เฉพาะเปิดหน้าผ่าน https หรือ localhost เท่านั้น (ดูหัวข้อกล้องใน [`CLAUDE.md`](../../../CLAUDE.md))
