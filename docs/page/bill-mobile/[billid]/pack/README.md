# Page: /page/bill-mobile/[billid]/pack

> ภาพรวมดูที่ [`../../../../../CLAUDE.md`](../../../../../CLAUDE.md) — ส่วนแนบรูป (Upload/Camera/ถ่ายรูป) โครงสร้างเหมือน [check](../check/README.md) ทุกประการ แต่หน้านี้มีฟีเจอร์เฉพาะตัวเพิ่ม (จำนวนลัง + พิมพ์ป้าย) ที่ check ไม่มี

Path: `app/page/bill-mobile/[billid]/pack`

## คืออะไร

หน้าสำหรับพนักงาน/คนขับใช้งานบนมือถือ (หรือคอม) เพื่อทำขั้นตอน "แพ็คบิล" ของบิลใบหนึ่ง รวมถึงแนบรูปหลักฐาน, ระบุจำนวนลัง, และพิมพ์ป้ายติดลัง — ไฟล์คู่แฝดของ [check](../check/README.md) เฉพาะส่วนแนบรูป

## ไฟล์หลัก

- `page.tsx` — state หลัก, `handleSaveImage` เรียก backend `POST /api/bill-pack-images/upload/:billCheckId` ทีละไฟล์ แล้ว refetch รายการรูป, ฟีเจอร์จำนวนลัง+พิมพ์ (ดูด้านล่าง)
- `components/bill-detail-image-form.tsx` — ฟอร์มแนบรูป มี 3 ปุ่มเหมือน [check](../check/README.md#ปุ่มแนบรูป-ปุ่มถ่ายรูป-ที่-3-เพิ่ม-2026-09-05) ทุกประการ (Upload / Camera แบบ `capture` attribute / ถ่ายรูปแบบ `getUserMedia` จริง — เพิ่ม 2026-09-05) เพราะเป็นไฟล์คู่แฝดที่คัดลอกโครงสร้างมาจากกัน

รายละเอียดปุ่มแนบรูปดูที่เอกสารของ [check](../check/README.md) แทน เพื่อไม่ให้ต้องแก้ 2 ที่ทุกครั้งที่ปรับ UI ตัวนี้ (ถ้า 2 หน้านี้เริ่มแตกต่างกันจริงในอนาคตมากกว่านี้ ค่อยแยกเอกสารออกจากกันทั้งหมด)

## จำนวนลัง (numberCrates) — auto-save + พิมพ์ป้ายหลายใบ (เพิ่ม 2026-09-05)

`page.tsx` มี `Select` ให้เลือกจำนวนลัง (ตัวเลข 1–150) ผูกกับ field `numberCrates` ของ `Bill` (backend, เก็บเป็น string) และปุ่ม "พิมพ์" สำหรับพิมพ์ป้ายติดลังแต่ละใบ

**Auto-save ตอนเลือก dropdown:** `onChangeNumberCrates(value)` ถูกเรียกทันทีที่เลือกค่าใน `Select` (ผ่าน prop `onChange` ที่แนบเพิ่มเข้าไปคู่กับ `Form.Item name="numberCrates"` — antd จะเรียกทั้ง `onChange` ที่เราแนบเองและ handler ภายในของ Form ให้ครบ ไม่ชนกัน) — เรียก `billServices.updateBill(billId, { numberCrates })` บันทึกลง DB ทันที ไม่ต้องรอกดปุ่ม "บันทึก" แล้วอัปเดต `managementData.dataBill.numberCrates` ใน state ทันทีด้วย (optimistic) เพื่อให้ label พิมพ์ preview ในหน้าอัปเดตตามทันที

⚠️ ปุ่ม "บันทึก" (submit ของ `<Form onFinish={submitBillPack}>`) เป็นคนละ action กัน — ปุ่มนั้นทำงานหนักกว่ามาก (ปิดสถานะแพ็คของเป็น COMPLETE, เล่นเสียงแจ้งเตือน, แล้ว `router.push` ออกจากหน้าไปเลย) การ auto-save จาก dropdown **ไม่แตะ flow นั้นเลย** เป็นแค่การบันทึกตัวเลขจำนวนลังเฉยๆ

**พิมพ์ป้ายตามจำนวนลัง:** `handlePrint()` ตอนกดปุ่ม "พิมพ์" จะ:
1. เรียก `billServices.findBillById(billId)` ดึงค่า `numberCrates` **สดจาก database ตรงๆ** ณ ตอนกดพิมพ์ (ไม่ใช้ค่าจาก state เฉยๆ กันกรณี state ไม่ sync)
2. เอาค่านั้น (fallback เป็น 1 ถ้าไม่มีค่า/parse ไม่ได้) มาทำซ้ำเนื้อหา label (`printRef.current.innerHTML`) ตามจำนวนครั้งเท่ากับจำนวนลัง
3. ใส่ CSS `page-break-after: always` ให้แต่ละ label ขึ้นหน้ากระดาษใหม่ (ยกเว้นใบสุดท้าย) เวลาสั่งพิมพ์จริงจะได้ 1 หน้าต่อ 1 ลัง

ก่อนหน้านี้พิมพ์ได้แค่ 1 ใบเสมอไม่ว่าจำนวนลังจะเป็นเท่าไหร่ — เป็นจุดที่ผู้ใช้ขอให้เพิ่ม
