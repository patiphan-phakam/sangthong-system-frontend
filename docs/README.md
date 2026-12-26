# sangthong-system-frontend — page/feature docs

เอกสารในโฟลเดอร์นี้จัดโครงสร้าง**ตรงกับ `app/page/` เป๊ะๆ** — หน้า `app/page/<path>` คู่กับ `docs/page/<path>/README.md` path เดียวกัน เพื่อให้หาเจอง่าย ไม่ต้องเดาว่าเอกสารของหน้าไหนอยู่ไฟล์ไหน

ภาพรวมทั้งระบบ (กฎ prod DB, dev commands, กฎการดูแลเอกสาร) ดูที่ [`../CLAUDE.md`](../CLAUDE.md) ก่อน แล้วค่อยไล่อ่านหน้าที่เกี่ยวข้องด้านล่าง

**เอกสารฝั่ง backend (คนละ git repo — `sangthong-system-backend`) แยกเก็บไว้ในเอกสารของ repo นั้นเอง ไม่รวมไว้ที่นี่** — อ้างอิงกันได้แค่ผ่านชื่อ endpoint ที่เรียก

## แนวกลาง UI

- [ui-guidelines.md](ui-guidelines.md) — สี ฟอนต์ (IBM Plex Sans Thai) ระยะ กรอบหน้า/เมนู `PageCard` สถานะโหลด (`useLoad` + `LoadState`) ตาราง ปุ่ม ข้อความ — อ่านก่อนทำหน้าใหม่หรือแก้หน้าเดิม

## หน้าที่มีเอกสารแล้ว

กลุ่ม Frame:

- [page/frame/create](page/frame/create/README.md) — สร้างโครง: ค้นหาบิลตามสายขนส่ง/ช่วงวันที่ (วันที่บิล ถ้าไม่มีใช้วันที่สร้าง) แล้วผูกเข้าโครง
- [page/frame/list](page/frame/list/README.md) — list โครง, ปุ่มลบ, filter default วันนี้
- [page/frame/check](page/frame/check/README.md) — list โครงที่ยืนยันเข้าสายขนส่งแล้ว, filter default วันนี้

กลุ่ม bill-mobile (ฟอร์มแนบรูปสำหรับพนักงาน/คนขับใช้งานบนมือถือ):

- [page/bill-mobile](page/bill-mobile/README.md) — list บิล + ปุ่มเปิดกล้องสแกนบาร์โค้ดเลขที่บิล
- [page/bill-mobile/[billid]/check](<page/bill-mobile/[billid]/check/README.md>) — แนบรูปขั้นตอนเช็คบิล, 3 ปุ่มถ่าย/อัปโหลดรูป
- [page/bill-mobile/[billid]/pack](<page/bill-mobile/[billid]/pack/README.md>) — แนบรูปขั้นตอนแพ็คบิล (หน้าคู่แฝดของ check) + จำนวนลัง auto-save + พิมพ์ป้ายหลายใบตามจำนวนลัง

กลุ่มระบบรถ:

- [page/transportation-line](page/transportation-line/README.md) — สายการขนส่ง: ร้านในสาย/ลำดับส่ง + ผูกร้านอัตโนมัติจากเลขขึ้นต้นรหัสลูกค้า MemberSoft (+ เรียงตาม ZONE)
- [page/fleet](page/fleet/README.md) — ระบบรถทั้งกลุ่ม: ภาพรวม/แจ้งเตือน, รถ, แจ้งซ่อม, คนขับ/ใบขับขี่, รายงาน, ตั้งค่า + การบล็อกรถซ่อมในหน้าขึ้นรถ
- [page/hr](page/hr/README.md) — HR / ลงเวลา: ลงเวลามือถือ (ผูกเครื่อง + GPS + รูปหน้า), ลา (ขอลา/ยอดวันลา/อนุมัติตามขั้น), ปฏิทินการลาบริษัท, ภาพรวม/สรุปสาย-ขาด-ลา/ลงแทน/ส่งออก, อนุมัติ/ใบลา/ใบเตือน, โบนัสประจำปี (+ โบนัสของฉัน), เงินเดือนรอบครึ่งเดือน / ข้อมูลเงินเดือน / เบิก-กู้ / สลิปของฉัน, ตั้งค่าพนักงาน การลา และวันหยุดบริษัท
- [page/partner](page/partner/README.md) — ระบบผู้แทน: หน้าผู้แทน `/partner` (ล็อกอินบัญชีผู้แทน, หน้าแรกงานค้าง + ประกาศ, งาน PO/ของคืน/ดีล, นัดหมาย, เสนอสินค้าใหม่, เอกสาร/สัญญา, ข้อมูลของฉัน — หน้าตาใหม่ คอม/มือถือ) และหน้าร้าน บัญชีผู้แทน / ตารางนัด / สินค้าใหม่จากผู้แทน / เอกสาร-สัญญาผู้แทน / ประกาศถึงผู้แทน + แผนกแม่/ย่อยในหน้าผู้ขาย
- [page/ar](page/ar/README.md) — ลูกหนี้ ช่วงที่ 1: ยอดค้างต่อร้าน/รายชื่อโทรตาม, รับเงิน 2 ขั้น (บันทึก → ยืนยันเงินเข้า คนละคน) ตัดบิลเก่าสุดก่อน + สลิป/เช็ค, ตรวจเงินรายวัน, อายุหนี้ (`ar/aging`), ลูกหนี้ค้างชำระรายบิลแบบ Membersoft (`ar/outstanding` + พิมพ์ `/print/ar-outstanding`), ยอดยกมา MemberSoft, พิมพ์ใบเสร็จ `/print/ar-receipt/[id]`
- [page/purchasing/promo-claims](page/purchasing/promo-claims/README.md) — ของแถมที่แจก / ใบเบิกคืน (CL): โปรนับยอดจากแผนก/บริษัท, ส่งออก Excel ส่งผู้แทน
- [page/purchasing/promotions](page/purchasing/promotions/README.md) — โปรโมชั่นของแถม: โปรที่ยกจาก MemberSoft (ตัวกรอง, ป้าย, เปิดทีเดียว)
- [page/pos](page/pos/README.md) — ขายหน้าร้าน: Pop up โปร, ป้ายประเภทลูกค้า/ระดับราคา, สลิปโอนไม่บังคับ (ส่วนที่เพิ่ม 2026-12-20) · ค่าเชียร์ `pos/commission` (2026-12-26)
- [page/finance/payables](page/finance/payables/README.md) — เจ้าหนี้/จ่ายเงิน: ค้นเลข Invoice, ผู้แทนเซ็นรับเงินบนจอ, พิมพ์ใบยืนยันการชำระ
- [แจ้งเตือนกลาง (กระดิ่ง)](page/notifications/README.md) — `/page/notifications`, ตั้งค่า, สายสด SSE
- [page/products](page/products/README.md) — สินค้า (ระบบเดิม, ตาราง core) ช่วงเปลี่ยนผ่านไป master-data + จุดวางขายหน้าร้าน (shelf)
- [master/customer-requests](page/master/customer-requests/README.md) — ลูกค้ารออนุมัติจาก ecommerce + ส่งลูกค้ากลับระบบเดิม

## หน้าที่ยังไม่มีเอกสาร

ที่เหลือใน `app/page/` (bill, customers-management, dashboard, driver, order-list, report, transport-dashboard, users-management, wallboard, ...) — ยังไม่ได้เขียน อ่านจากโค้ดตรงๆ ไปก่อน

## กติกาเพิ่มเอกสารใหม่

1. สร้างโฟลเดอร์ `docs/page/<path>/` ให้ path ตรงกับ `app/page/<path>/` เป๊ะ
2. ใส่ไฟล์ `README.md` ในนั้น
3. เพิ่มลิงก์ในหัวข้อ "หน้าที่มีเอกสารแล้ว" ของไฟล์นี้ และย้ายชื่อออกจาก "หน้าที่ยังไม่มีเอกสาร"
4. อ้างอิงฝั่ง backend ได้แค่ผ่านชื่อ endpoint (เช่น `GET /api/frame`) ห้ามอ้าง path ไฟล์/implementation ของ backend repo ตรงๆ
5. ถ้าเปลี่ยนโค้ดของหน้านั้นในอนาคต ต้องกลับมาอัปเดตไฟล์นี้ด้วย (ดู "กฎการดูแลเอกสาร" ใน [`../CLAUDE.md`](../CLAUDE.md))
