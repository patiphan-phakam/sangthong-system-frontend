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

โปรเจกต์นี้ไม่ได้ต่อ database เอง แต่เรียก API ของ `sangthong-system-backend` (`services/core`) ซึ่ง**เชื่อมกับ production database จริง** — ตอน dev local `BACKEND_URL` ใน `next.config.js` ชี้ไป `http://localhost:4000` (รันอยู่กับ prod DB เหมือนกัน), ตอน production ชี้ไป `https://sangthongadmin.com/public` (ดูหัวข้อ HTTPS ด้านล่าง)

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

`.dockerignore` ตัด `node_modules`, `.next`, `.git`, `*.tar` ออกจาก build context — `Dockerfile` ติดตั้ง dependency (stage `deps`, ใช้ `yarn --frozen-lockfile` เพราะมี `yarn.lock`) และ build `.next` เองข้างใน image อยู่แล้ว ไม่ต้องใช้ของเครื่อง local (ถ้าไม่ตัด `COPY . .` จะเอา `node_modules` ของ macOS ไปทับของ Linux)

## เอกสารเฉพาะหน้า/feature

แนวกลาง UI (สี ฟอนต์ กรอบหน้า สถานะโหลด ตาราง ปุ่ม ข้อความ) อยู่ที่ [`docs/ui-guidelines.md`](docs/ui-guidelines.md) — ค่าจริงใน `config/theme.ts`

โฟลเดอร์ [`docs/`](docs/README.md) จัดโครงสร้าง**ตรงกับ `app/page/` เป๊ะๆ** — หน้า `app/page/<path>` คู่กับ `docs/page/<path>/README.md` ชื่อ/path เดียวกัน (สารบัญเต็มอยู่ที่ [`docs/README.md`](docs/README.md))

## ปัญหาที่เจอบ่อย

### ปุ่มถ่ายรูป (กล้อง) ใช้ไม่ได้บน production — "เบราว์เซอร์นี้ไม่รองรับกล้อง..." (แก้แล้ว 2026-09-08)

**สาเหตุ:** `navigator.mediaDevices.getUserMedia` (ใช้ใน `bill-detail-image-form.tsx` ทั้งของ `check/` และ `pack/` และในตัวสแกนบาร์โค้ด `app/page/bill-mobile/components/barcode-scanner-modal.tsx`) เป็น browser API ที่เบราว์เซอร์จะซ่อนไว้ (`undefined`) เสมอถ้าเปิดหน้าเว็บผ่าน HTTP ธรรมดา (ยกเว้น `localhost`) — เป็นข้อบังคับ security ของเบราว์เซอร์เอง ไม่ใช่บั๊กโค้ด โดเมน production เดิมคือ `http://sangthongadmin.com` (ไม่มี HTTPS) จึงชนเงื่อนไขนี้ทุกครั้ง

**แก้แล้ว:** เพิ่ม HTTPS ให้ `sangthongadmin.com` ผ่าน **Cloudflare** (nameserver ย้ายมาจาก GoDaddy, DNS record เดิมยกมาเหมือนเดิม, proxy สถานะสีส้ม) ตั้ง SSL/TLS mode เป็น **"Flexible"** — origin server (nginx, `/etc/nginx/conf.d/sangthongadmin.com.conf`) **ไม่ต้องแก้อะไรเลย** ยังฟัง HTTP port 80 เหมือนเดิมทุกอย่าง เพราะ Cloudflare เป็นคนทำ TLS termination แทน (`browser ⇄ HTTPS ⇄ Cloudflare ⇄ HTTP ⇄ nginx เดิม`)

**สิ่งที่ต้องแก้พร้อมกันในโค้ด (ทำแล้ว):**
- `next.config.js` → `BACKEND_URL`, `NEXTAUTH_URL` เปลี่ยนจาก `http://sangthongadmin.com` เป็น `https://sangthongadmin.com`
- `app/page/bill-mobile/services/bill.service.ts` และ `bills.service.ts` → `textspeakUrl` (hardcode URL แยกจาก axios instance หลัก) เปลี่ยนเป็น `https://` ด้วย — ไม่งั้นโดน browser บล็อกแบบ mixed-content (fetch ไป `http://` จากหน้าที่โหลดผ่าน `https://`)
- ถ้าเจอ URL แบบ hardcode เต็ม (`http://sangthongadmin.com/...`) อยู่ที่อื่นอีกในอนาคต ต้องเปลี่ยนเป็น `https://` เช่นกัน — เช็คด้วย `grep -rn "http://sangthongadmin.com" app/`

**หมายเหตุ:** `http://sangthongadmin.com` (ไม่มี HTTPS) **ยังใช้งานได้ตามปกติคู่กัน** เพราะมี service ภายนอกอื่นดึงข้อมูลผ่าน URL นี้ตรงๆ อยู่ — **ห้ามเปิด "Always Use HTTPS" ใน Cloudflare (SSL/TLS → Edge Certificates)** เด็ดขาด เพราะจะ force redirect HTTP → HTTPS แล้วทำให้ service ภายนอกที่เรียกผ่าน `http://` ตรงๆ (ไม่ follow redirect) พังทันที

### รูปสินค้าจาก sangthongsaraburi.com — src เขียนเป็น http แต่เบราว์เซอร์ยิงเป็น https เอง (แก้แล้ว 2026-09-08)

**สาเหตุ:** หน้า bill/bill-mobile (`bill/`, `inprogress/`, `pack/`, `check/`, `bills/`) ดึงรูปสินค้าจาก `http://sangthongsaraburi.com/images/products/...` แบบ hardcode ตรงๆ ในโค้ด (คนละโดเมนกับ `sangthongadmin.com` ที่เป็น backend หลัก) — เซิร์ฟเวอร์นี้ไม่มี HTTPS และแก้ที่ต้นทางไม่ได้ (ไม่ใช่โดเมนที่ทีมนี้ดูแล) เบราว์เซอร์ที่โหลดหน้าเว็บผ่าน HTTPS จะ auto-upgrade request รูปที่เป็น `http://` ไปยังโดเมนอื่นเป็น `https://` ให้เองเสมอ (mixed-content upgrade, พฤติกรรม default ของเบราว์เซอร์) ถ้าปลายทางไม่รองรับ https จริง รูปจะโหลดไม่ขึ้นเลย

**แก้แล้ว:** เพิ่ม route proxy ฝั่งเราเองที่ [`app/api/images/products/[filename]/route.ts`](app/api/images/products/[filename]/route.ts) — fetch รูปจาก `http://sangthongsaraburi.com/images/products/${filename}` แบบ server-to-server (ไม่ใช่ browser เรียกตรง จึงไม่โดน mixed-content policy) แล้ว stream กลับให้ client ผ่าน endpoint ของเราเองที่เป็น https อยู่แล้ว (`/api/images/products/...`) จุดที่เรียกใช้ทั้ง 11 จุด (ทุกไฟล์ `bill-detail-filter.tsx`, `bill-detail-table.tsx`, `bill-detail-list.tsx`, `bill-detail-scanner.tsx` ใต้ `app/page/bill/` และ `app/page/bill-mobile/`) เปลี่ยนจาก URL ตรงเป็น `` `/api/images/products/${...}` `` แล้ว

**ถ้าเจอ URL แบบ hardcode `http://sangthongsaraburi.com/...` ที่อื่นอีกในอนาคต** ให้เปลี่ยนไปใช้ proxy route นี้แบบเดียวกัน — เช็คด้วย `grep -rn "sangthongsaraburi.com" app/` (ยกเว้นในตัว route proxy เองที่ต้องมี URL นี้อยู่)

### Error message จาก backend ไม่ขึ้น เห็นแค่ "ลบ/บันทึกไม่สำเร็จ" ทั่วไป (แก้แล้ว 2026-09-05)

**สาเหตุเดิม:** `app/lib/axios/hooks/userAxiosAuth.ts` มี interceptor ที่เรียก `Promise.reject(error)` โดย**ไม่มี `return`** ทั้งใน request และ response interceptor — ทำให้ error ทุกตัว (ที่ไม่ใช่ 401) ถูกกลืนหายกลายเป็น resolve ด้วยค่า `undefined` แทนที่จะ reject จริง จากนั้นโค้ดที่เขียนแบบ `.then((res) => res.data)` จะโยน `TypeError` (อ่าน `.data` ของ `undefined`) แล้ว catch block ทุกที่ในแอปจะเห็นแค่ error ทั่วไปแทนข้อความจริงจาก backend เสมอ

**แก้แล้ว:** เพิ่ม `return` หน้า `Promise.reject(error)` ทั้ง 2 จุด — ถ้าเจอ pattern เดียวกัน (error handler ของ interceptor ไม่ `return`) ที่ไฟล์อื่นในอนาคต ให้แก้แบบเดียวกัน

### ใส่คลาส Tailwind `border-*` แล้วขอบไม่ขึ้น

**สาเหตุ:** `tailwind.config.ts` ตั้ง `corePlugins.preflight: false` (กันไม่ให้ชนกับ style ของ antd) ทำให้ไม่มี reset `border-style: solid` ให้ทุก element — `border-2 border-red-500` เลยได้แค่ความหนา/สี แต่ style ยังเป็น `none`

**วิธีแก้:** ใส่ `border-solid` เพิ่มทุกครั้งที่ใช้ `border` / `border-*` ของ Tailwind (เช่นกรอบเล็งใน `app/page/bill-mobile/components/barcode-scanner-modal.tsx`)
