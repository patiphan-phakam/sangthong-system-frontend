# Page: /page/frame/check

> ภาพรวมดูที่ [`../../../../CLAUDE.md`](../../../../CLAUDE.md)

Path: `app/page/frame/check`

## คืออะไร

หน้ารายการ "สายขนส่งที่ยืนยันแล้ว" — แสดงโครง (Frame) ที่ถูกจัดลำดับและกด "ยืนยัน" จากหน้า [list](../list/README.md) ไปแล้ว มี `[checkid]/page.tsx` เป็นหน้าดูรายละเอียดรายตัว (checklist บิลในเที่ยวนั้น)

## ไฟล์หลัก

- `page.tsx` — เรียก backend `GET /api/transportation-route/findlistcheck` (list สายขนส่งที่ยืนยันแล้ว พร้อมชื่อบิลที่รวมไว้)
- `[checkid]/page.tsx` — เรียก backend endpoint ของโมดูล `transportationRouteDetail` เพื่อแสดงรายละเอียด checklist ของสายขนส่งนั้น
- `components/frame-desciption-filters.tsx` — ฟอร์ม filter (ไฟล์แยกจากหน้า list แต่หน้าตา/field เหมือนกัน — เป็นไฟล์คนละตัว ไม่ได้ share component กัน)

## ความสัมพันธ์กับหน้า list

โครงที่โผล่ในหน้านี้ = โครงที่**ลบไม่ได้แล้ว**จากหน้า [list](../list/README.md) เพราะ backend จะบล็อกการลบโครงที่ยืนยันเข้าสายขนส่งไปแล้ว (ป้องกันไม่ให้ข้อมูล checklist ในหน้านี้พัง) — รายละเอียดเหตุผลฝั่ง backend อยู่ใน backend repo แยกต่างหาก

## Filter default วันนี้ (เพิ่ม 2026-09-05)

`components/frame-desciption-filters.tsx`: ช่อง "วันที่เริ่ม"/"วันที่สิ้นสุด" (`startDate`/`endDate`) มี `initialValue={dayjs()}` เหมือนหน้า list — เปิดหน้ามาจะเห็นวันนี้ default ให้อัตโนมัติ
