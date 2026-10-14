# Page: /page/frame/create

> ภาพรวมดูที่ [`../../../../CLAUDE.md`](../../../../CLAUDE.md)

Path: `app/page/frame/create`

## คืออะไร

หน้า "สร้างโครง" — เลือกสายขนส่ง + ช่วงวันที่ (+ ประเภทการจัดส่ง) แล้วกด "ค้นหา" เพื่อดึงบิลของลูกค้าในสายนั้น จากนั้นกด "ยืนยัน" เพื่อสร้างโครงพร้อมผูกบิลทั้งหมดที่ค้นเจอเข้าไป

## ไฟล์หลัก

- `page.tsx` — state หลัก, `onSearchValue` (ค้นหาบิล), `handdleSaveFrame` (สร้างโครง)
- `components/frame-create.tsx` — ฟอร์มค้นหา + ตารางบิล (คอลัมน์ No., รหัสบิล, ชื่อร้าน, สร้างเมื่อ, บิลวันที่)

## ฟอร์มค้นหา

| ช่อง | name | หมายเหตุ |
|---|---|---|
| เลือกสายขนส่ง | `tptlId` | required, options จาก `transportationServices.findTransportsOptions()` |
| ประเภทการจัดส่ง | `deliveryType` | multiple, optional — ซื้อหน้าร้าน / ขนส่งร้าน / ขนส่งเอกชน / มารับเอง / ส่งรอบเมือง |
| วันที่เริ่ม / วันที่สิ้นสุด | `startDate` / `endDate` | default เป็นวันนี้ (set ใน `getConfig`) — ถ้าวันที่เริ่ม > วันที่สิ้นสุด จะเตือนและไม่ค้นหา |

กด "ค้นหา" → `onSearchValue` ปัดวันที่เป็น `startOf("day")` / `endOf("day")` เก็บเงื่อนไขไว้ใน state `searchParams` แล้วโหลดหน้า 1 ผ่าน `fetchBillPage` → `GET /api/transportation-line-customer/listbill/:tptlId?date[]=...&deliveryType[]=...&take=...&skip=...`

### Pagination ฝั่ง server (เพิ่ม 2026-10-13)

- ตารางโหลดทีละหน้า ไม่ได้โหลดบิลทั้งหมดทีเดียว — backend คืน `{ data, total }` เมื่อส่ง `take`/`skip`
- เลือกจำนวนต่อหน้าได้ 10 / 20 / 50 / 100 (default 10), แสดง "ทั้งหมด X รายการ"
- เปลี่ยนหน้า/จำนวนต่อหน้า → `onTableChange` โหลดใหม่ด้วย `searchParams` ล่าสุด (ไม่อ่านค่าจากฟอร์มใหม่ — ต้องกด "ค้นหา" ถ้าเปลี่ยนเงื่อนไข) กด "ค้นหา" ใหม่จะกลับไปหน้า 1
- คอลัมน์ "No." นับต่อเนื่องข้ามหน้า (`skip + index + 1`)
- ลำดับบิลเรียงตาม `bill_date` (ถ้าไม่มีใช้ `create_at`) จาก backend

### ช่วงวันที่กรองด้วยวันที่อะไร (เปลี่ยน 2026-10-13)

backend กรองด้วย **วันที่บิล (`bill_date`) ถ้ามี, ถ้าไม่มีใช้วันที่สร้างบิล (`create_at`)** — ก่อนหน้า 2026-10-13 ใช้ `create_at` อย่างเดียว (รายละเอียด implementation อยู่ในเอกสารของ backend repo)

ตารางแสดงทั้ง 2 วันที่: คอลัมน์ "สร้างเมื่อ" = `create_at`, คอลัมน์ "บิลวันที่" = `bill_date` (เพิ่ม 2026-10-13, ถ้าไม่มีค่าแสดง `-`) — ช่วงที่ค้นหาจะตรงกับ "บิลวันที่" ถ้ามีค่า, ไม่งั้นตรงกับ "สร้างเมื่อ"

⚠️ ห้ามส่งค่าว่างเข้า `formatDateTime` ตรงๆ — `formatDateTime(undefined)` จะได้ `dayjs(undefined)` = เวลาปัจจุบัน (ไม่ได้เช็ค `undefined`) คอลัมน์ "บิลวันที่" จึงเช็คค่าก่อนแล้วแสดง `-`

หมายเหตุ: state ชื่อ `billDate` ใน `page.tsx` เป็นแค่ช่วงวันที่ default (วันนี้) ที่ใช้กับ `onChangSelectLise` (ตอนนี้ไม่ได้ผูกกับ Select แล้ว — ถูก comment ไว้) ไม่ได้หมายถึงคอลัมน์ `bill_date`

## ปุ่ม "ยืนยัน" (สร้างโครง) — ⚠️ แก้ข้อมูลจริง

`handdleSaveFrame`:

0. ดึงบิลทั้งหมดตาม `searchParams` (ถ้ายังไม่เคยกดค้นหา = ไม่มีบิล)
1. `POST /api/frame` — `{ tptlId, tptlName, frameStatus: "COMPLETE", userId }`
2. ถ้าได้ `frameId` → `POST /api/frame-detail/createMany/:frameId` ผูก**บิลทุกใบที่ตรงกับการค้นหาล่าสุด** เข้ากับโครง (`billId`, `cusIdMembersoft`)

⚠️ เพราะตารางแสดงทีละหน้า `dataBills` มีแค่หน้าปัจจุบัน — ก่อนสร้างโครง `handdleSaveFrame` จึงเรียก `findListBillByTptlId` ด้วย `searchParams` แบบ**ไม่ส่ง pagination** (ได้ array ทั้งหมด) แล้วใช้ชุดนั้นผูกกับโครง ห้ามเปลี่ยนกลับไปใช้ `dataBills` ไม่งั้นจะผูกแค่บิลหน้าที่เปิดอยู่ ลำดับ `level` ในโครงจึงตรงกับลำดับในตาราง
3. redirect ไป `/page/frame/:frameId`
