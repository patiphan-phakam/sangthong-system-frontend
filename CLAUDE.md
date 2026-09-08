# sangthong-system-frontend

คู่มือสำหรับ AI/Developer ที่เข้ามาทำงานในโปรเจกต์นี้ — อ่านไฟล์นี้ก่อนเริ่มงานทุกครั้ง

## สารบัญ

- [⚠️ Production Database (ผ่าน backend)](#️-production-database-ผ่าน-backend)
- [กฎการดูแลเอกสาร](#กฎการดูแลเอกสาร)
- [สถาปัตยกรรมโปรเจกต์](#สถาปัตยกรรมโปรเจกต์)
- [Dev commands](#dev-commands)
- [เอกสารเฉพาะหน้า/feature](#เอกสารเฉพาะหน้าfeature)
- [ปัญหาที่เจอบ่อย](#ปัญหาที่เจอบ่อย)

---

## ⚠️ Production Database (ผ่าน backend)

โปรเจกต์นี้ไม่ได้ต่อ database เอง แต่เรียก API ของ `sangthong-system-backend` (`services/core`) ซึ่ง**เชื่อมกับ production database จริง** (`BACKEND_URL` ใน `next.config.js` ปัจจุบันชี้ไป `http://localhost:4000` ซึ่งรันอยู่กับ prod DB)

**กฎเดียวกับฝั่ง backend:** ก่อนทำ action ที่มีผลเปลี่ยนแปลงข้อมูลจริงผ่านหน้าเว็บ (ลบ, สร้าง, อัปเดตข้อมูลสำคัญ, ยิง API ที่ mutate ข้อมูล) ต้องถามผู้ใช้และรอยืนยันก่อนทุกครั้ง — ดูรายละเอียดกฎเต็มที่ `sangthong-system-backend/CLAUDE.md` (คนละ git repo)

---

## กฎการดูแลเอกสาร

เหมือนกับฝั่ง backend: เมื่อทำการเปลี่ยนแปลงอะไรก็ตามที่กระทบสิ่งที่เอกสารเหล่านี้อธิบายไว้ **ต้องอัปเดต `.md` ที่เกี่ยวข้องทุกไฟล์ในรอบเดียวกัน** ไม่ปล่อยให้เอกสารตกยุค รวมถึงการแก้ UI เล็กๆ น้อยๆ ด้วย ไม่ใช่แค่งานใหญ่ระดับสถาปัตยกรรม

**⚠️ repo นี้กับ `sangthong-system-backend` เป็นคนละ git repo กัน — ห้ามเขียนรายละเอียดของอีกฝั่งลงในเอกสารของ repo นี้ (และห้ามทำกลับกัน)** จะอ้างอิงกันได้แค่ผ่าน "endpoint/route ที่เรียก" (เช่น `GET /api/frame`) ซึ่งเป็น interface กลางระหว่าง 2 repo เท่านั้น ไม่ใช่ path ไฟล์หรือรายละเอียด implementation ของอีกฝั่ง

---

## สถาปัตยกรรมโปรเจกต์

Next.js (App Router) — โครงสร้างหน้าอยู่ใต้ `app/page/<feature>/...` ตาม route จริง เช่น `app/page/frame/list`, `app/page/bill-mobile/[billid]/check`

เรียก backend ผ่าน `axios` instance ที่ตั้งค่าไว้ที่ `app/lib/axios/` — ใช้ hook `useAxiosAuth` (`app/lib/axios/hooks/userAxiosAuth.ts`) แนบ Authorization header อัตโนมัติ

## Dev commands

```bash
npm install
npm run dev     # next dev, ค่า default รันที่ port 3000, เรียก backend ที่ BACKEND_URL ใน next.config.js
npm run build
npm run start
```

## เอกสารเฉพาะหน้า/feature

โฟลเดอร์ [`docs/`](docs/README.md) จัดโครงสร้าง**ตรงกับ `app/page/` เป๊ะๆ** — หน้า `app/page/<path>` คู่กับ `docs/page/<path>/README.md` ชื่อ/path เดียวกัน (สารบัญเต็มอยู่ที่ [`docs/README.md`](docs/README.md))

## ปัญหาที่เจอบ่อย

### Error message จาก backend ไม่ขึ้น เห็นแค่ "ลบ/บันทึกไม่สำเร็จ" ทั่วไป (แก้แล้ว 2026-09-05)

**สาเหตุเดิม:** `app/lib/axios/hooks/userAxiosAuth.ts` มี interceptor ที่เรียก `Promise.reject(error)` โดย**ไม่มี `return`** ทั้งใน request และ response interceptor — ทำให้ error ทุกตัว (ที่ไม่ใช่ 401) ถูกกลืนหายกลายเป็น resolve ด้วยค่า `undefined` แทนที่จะ reject จริง จากนั้นโค้ดที่เขียนแบบ `.then((res) => res.data)` จะโยน `TypeError` (อ่าน `.data` ของ `undefined`) แล้ว catch block ทุกที่ในแอปจะเห็นแค่ error ทั่วไปแทนข้อความจริงจาก backend เสมอ

**แก้แล้ว:** เพิ่ม `return` หน้า `Promise.reject(error)` ทั้ง 2 จุด — ถ้าเจอ pattern เดียวกัน (error handler ของ interceptor ไม่ `return`) ที่ไฟล์อื่นในอนาคต ให้แก้แบบเดียวกัน
