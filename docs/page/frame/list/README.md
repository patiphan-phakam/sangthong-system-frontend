# Page: /page/frame/list

> ภาพรวมดูที่ [`../../../../CLAUDE.md`](../../../../CLAUDE.md)

Path: `app/page/frame/list`

## คืออะไร

หน้ารายการ "โครง" (Frame) — list, filter ตามช่วงวันที่/ชื่อสายขนส่ง, เลือกหลายโครงเพื่อเอาไปจัดลำดับสร้างสายขนส่ง (ผ่านปุ่ม "ยืนยัน"), และลบโครง

## ไฟล์หลัก

- `page.tsx` — state หลัก (`managementData`), เรียก backend `GET /api/frame` (list), `DELETE /api/frame/:frameId` (ลบ)
- `components/frame-description-table.tsx` — ตาราง, คอลัมน์ "ลบ" ต่อแถว
- `components/frame-desciption-filters.tsx` — ฟอร์ม filter (ชื่อไฟล์สะกดผิดตั้งแต่ต้น "desciption" ไม่ใช่ "description" — คงไว้ตามเดิม ไม่เปลี่ยนชื่อไฟล์เพราะกระทบ import หลายที่)
- `components/frame-description-manage.tsx` — Modal จัดลำดับโครงที่เลือกไว้ + ปุ่ม "ยืนยัน" (สร้าง TransportationRoute ที่ backend)

## ปุ่มลบ (เพิ่ม 2026-09-05)

`frame-description-table.tsx`: คอลัมน์ "ลบ" ใช้ `Popconfirm` ("ต้องการลบข้อมูลนี้ใช่หรือไม่ ?") ก่อนยิงลบจริง กัน misclick — เรียก `FrameServices.deleteFrame(frameId)` → `DELETE /api/frame/:frameId`

**พฤติกรรมฝั่ง backend (นอกเหนือขอบเขตของ repo นี้ ดูรายละเอียดที่ backend repo):** ลบแบบ cascade (ลบข้อมูลบิล/รูปที่ผูกไว้ให้อัตโนมัติ) ยกเว้นโครงที่ถูก "ยืนยัน" เข้าสายขนส่งไปแล้ว จะถูกบล็อกไม่ให้ลบ — ถ้าเจอ error "ไม่สามารถลบข้อมูลได้ เนื่องจากโครงนี้ถูกยืนยันเข้าสายขนส่งแล้ว" คือพฤติกรรมที่ตั้งใจ ไม่ใช่ bug

หลังลบสำเร็จ: `page.tsx` เอา frame ออกจาก `selectedFrames` (ถ้าเคยติ๊กไว้) และ set `loading: true` เพื่อ trigger fetch รายการใหม่

## Filter default วันนี้ (เพิ่ม 2026-09-05)

`frame-desciption-filters.tsx`: ช่อง "วันที่เริ่ม"/"วันที่สิ้นสุด" (`startDate`/`endDate`) มี `initialValue={dayjs()}` — เปิดหน้ามาจะเห็นวันนี้ default ให้อัตโนมัติ ไม่ต้องเลือกเอง

## URL เดิม `/page/report/frame` (2026-12-23)

หน้า `app/page/report/frame` เดิมเป็นหน้าสินค้าที่คัดลอกมาแล้วทำค้าง (ไม่อยู่ในเมนู, ไม่โหลดข้อมูล, ปุ่ม Add ยิง `POST api/product` สร้างสินค้าจริงได้) — ปิดแล้ว เหลือแค่ redirect มาหน้านี้
