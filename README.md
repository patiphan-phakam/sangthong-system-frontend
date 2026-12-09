# sangthong-system-frontend
frontend for sangthong

## รันในเครื่อง dev (ไม่ชี้ production)

ค่า URL ทั้งหมดอ่านจาก env — ไม่ตั้ง = ค่า production ใน `next.config.js` ดังนั้น **บนเครื่อง dev ต้องมี `.env.local`** (git-ignored):

```bash
BACKEND_URL=http://localhost:4000        # core
NEXTAUTH_URL=http://localhost:3000
AUTH_SECRET_KEY=<สุ่มเอง>
PURCHASING_URL=http://127.0.0.1:4200     # service จัดซื้อ
INVENTORY_URL=http://127.0.0.1:4300      # service คลัง
FINANCE_URL=http://127.0.0.1:4400        # service การเงิน
RETURNS_URL=http://127.0.0.1:4500        # service คืนสินค้า / CN ลูกค้า
MASTER_URL=http://127.0.0.1:4600         # service ข้อมูลหลัก (สินค้า หน่วย บาร์โค้ด ราคา ลูกค้า)
SALES_URL=http://127.0.0.1:4700          # service ขายหน้าร้าน (POS)
```

เบราว์เซอร์เรียก service ใหม่ผ่าน `/svc/<purchasing|inventory|finance|returns|master|sales>/...` ซึ่ง Next ส่งต่อให้ (rewrites ใน `next.config.js`) — ไม่ต้องเปิด CORS ที่ service

## เมนูจัดซื้อ / คลังสินค้า / การเงิน / คืนสินค้า

หน้าอยู่ที่ `app/page/{purchasing,inventory,finance,returns,master}` ใช้ helper ร่วมใน `app/lib/pif/` (API + token, ชื่อสินค้า/หน่วยจาก core, ผู้ขาย, ข้อความไทย)

- เมนูแสดงตาม module ของ core: `pc*` (จัดซื้อ — รวม `pc-sr` รายงานยอดขาย, `pc-pm` โปรโมชั่น, `pc-au` ประวัติการทำงาน, `pc-st` ตั้งค่า), `iv*` (คลัง), `fn*` (การเงิน), `rt*` (คืนสินค้า: `rt-ov` ภาพรวม, `rt-dr` แอปคนขับ, `rt-in` รับเข้าและตรวจ, `rt-sr` ส่งคืนบริษัท, `rt-cn` CN ลูกค้า, `rt-cs` ค้นหา) — ดู `groupRolesConfig` ใน `config/menu.tsx`; ผู้ใช้ที่มี module `admin` เห็นทั้งหมด **ก่อนเปิดให้คนอื่นใช้ ต้องเพิ่ม module เหล่านี้ในตาราง `module` ของ core**
- ข้อมูลหลัก (`/page/master/*`): สินค้า+หน่วย+บาร์โค้ด+ราคา (`products`, `products/[id]`), ราคาพิเศษลูกค้า (`special-prices`), แจ้งเตือนราคา (`price-alerts`), ลูกค้า (`customers`, `customers/[id]` — ที่อยู่+พิกัด/ผู้ติดต่อ/เครดิต/กลุ่ม), ผู้ขาย (`suppliers`, `suppliers/[id]` — บัญชีธนาคารขอ→อีกคนอนุมัติ, สินค้าของผู้ขาย), ข้อมูลอ้างอิง+หมวดสินค้า (`reference`), แท็บหมวด (`products/[id]/categories-tab.tsx` — หมวดหลัก ☆, ยืนยันหมวดประเภทที่ต้องตรวจ) และแท็บข้อมูลยา (`products/[id]/drug-tab.tsx`) ในหน้าสินค้า, ประวัติการทำงาน (`audit` + แท็บ "ประวัติ" ในสินค้า/ลูกค้า/ผู้ขาย ใช้ `app/lib/pif/audit-history.tsx`), ปักหมุดลูกค้า (`customer-pins` — สำหรับขนส่ง วางพิกัด/ลิงก์ Google Maps ด้วย `parseLatLng` ใน `party.tsx`), แท็บหน่วย: ชื่อเรียกเฉพาะสินค้า + คนที่มีแค่สิทธิ์ `unit_weight.manage` (คลัง) แก้ได้เฉพาะน้ำหนัก/ขนาด; ฟอร์มที่อยู่/ผู้ติดต่อใช้ร่วมใน `app/lib/pif/party.tsx`; เมนูใหม่ใช้ module code `md-c` / `md-s` / `md-r` / `md-pin` / `md-log` (บทบาทที่ไม่ใช่ admin ต้องเพิ่มที่หน้า Module ของ core); พิมพ์ป้ายบาร์โค้ดที่ `/print/labels` (ข้อมูลส่งผ่าน sessionStorage `master.labels`, วาด EAN-13 เป็น SVG เองใน `app/lib/pif/master.tsx`, รหัสอื่นเป็น QR)
- ขายหน้าร้าน (`/page/pos/*`, service sales): หน้าขาย `pos` (เลือกเครื่องครั้งแรก เก็บใน localStorage `pos.terminalId`; หลายบิลเป็นแท็บ, ยิงบาร์โค้ด/ค้นชื่อ, `5*รหัส`, เปลี่ยนหน่วย/ราคา/ส่วนลดในตาราง, ลูกค้า, ระดับราคา, VAT, พักบิล/เรียกคืน, ชำระหลายช่องทาง; ใช้แป้นพิมพ์ล้วนได้ — ปุ่มลัดตั้งได้รายคน (F1 ที่หน้าขาย) และค่าเริ่มของร้าน (แท็บ "ปุ่มลัด" ในตั้งค่า), รายการคำสั่ง/ปุ่มเริ่มต้น/ตัวรับปุ่มอยู่ที่ `app/lib/pif/pos-keys.tsx` (เพิ่มคำสั่งใหม่ = เพิ่มใน `ACTIONS` แล้วจัดการใน `runAction` ของหน้าขาย; จับปุ่มด้วย `e.code` แป้นไทย/อังกฤษเหมือนกัน; ปุ่มที่ไม่มี Ctrl/Alt เช่น ↑↓ Del ทำงานเฉพาะตอนช่องค้นว่าง), หน้าต่างเลือกหน่วย/บิลที่พักกดเลข 1–9; ยอดคำนวณที่ `POST /sales/quote` ทุกครั้งที่แก้; สมาชิก/แต้ม/แพ้ยาอยู่ที่ `app/lib/pif/pos-member.tsx` — สมัครสมาชิก (Alt+M), แต้ม (Alt+T ดู/ปรับ, Alt+R ใช้แต้ม), ข้อมูลสุขภาพ (Alt+Y, ต้องมีสิทธิ์ health.view — บันทึกได้หลังขอความยินยอม, ถอนความยินยอม = ลบข้อมูล, แบบฟอร์มลงนาม A4 `/print/pos-consent` ข้อมูลส่งทาง sessionStorage `pos.consent`, ข้อความตั้งได้ที่แท็บ "ความยินยอมข้อมูลสุขภาพ" ในตั้งค่า) + เตือนแพ้ยาและยืนยันก่อนชำระ; ร้านยาอยู่ที่ `app/lib/pif/pos-pharmacy.tsx` — ชุดยา (Alt+S), แก้วิธีใช้บนฉลากรายบรรทัด (Alt+E), พิมพ์ฉลากยา (F11 → `/print/pos-labels` ข้อมูลส่งทาง sessionStorage `pos.labels`), กรอกข้อมูลยาควบคุมในหน้ารับชำระ, จอลูกค้า `/print/pos-display` (BroadcastChannel `pos-display-<terminalId>`)), บัญชียาควบคุม `pos/controlled` (สิทธิ์ control.report), รายงานขาย `pos/reports` (สิทธิ์ pos.report — มุมมองวัน/เดือน/ชั่วโมง/วันในสัปดาห์/พนักงาน/เครื่อง/กะ/ลูกค้า/ช่องทาง/สินค้า/หมวด/ยี่ห้อ, เทียบช่วงก่อนหน้า, กราฟแท่งทำด้วย div (ไม่มีไลบรารีกราฟ), CSV), รายงานปิดกะ 80 มม. `/print/pos-shift/[id]` (เปิดเองหลังปิดกะ), บิลขาย/กะ `pos/sales` (พิมพ์ซ้ำ, ยกเลิกบิล, ใบกำกับภาษีเต็มรูป: ออก/พิมพ์/ยกเลิก, ใบรวมหลายบิล `MultiTaxInvoiceModal` → `POST /tax-invoices`, รับคืนสินค้าบางรายการ (สิทธิ์ `sale.return`; ที่หน้าขายกด Alt+J พิมพ์เลขที่บิล = `ReturnFromPos`) — หน้าต่างรับคืน/รายการใบคืนอยู่ที่ `app/lib/pif/pos-return.tsx` ยอดคิดที่ `POST /sales/:id/returns/preview`, ใบรับคืน/ใบลดหนี้ 80 มม. `/print/pos-return/[id]` + ใบลดหนี้เต็มรูป A4 `/print/pos-credit-note/[id]` (ปุ่ม "ใบลดหนี้ A4" เมื่อบิลมีใบกำกับเต็มรูปตอนรับคืน); ยกเลิกใบรับคืน (สิทธิ์ `sale.void`, เฉพาะใบล่าสุดของบิล, กะที่รับคืนต้องยังเปิด) ปุ่ม "ยกเลิก" ใน `ReturnList`), ใบกำกับภาษีเต็มรูป A4 `/print/pos-tax-invoice/[id]` (ฟอร์มผู้ซื้อ + รายการในบิลอยู่ที่ `app/lib/pif/pos-tax.tsx`, ปุ่มในหน้าต่าง "ชำระแล้ว" ของหน้าขาย), ปัดเศษเงินสดในหน้ารับชำระใช้ `quote.cashPayable` เมื่อจ่ายเงินสดล้วน, QR พร้อมเพย์ (ค่าตั้ง `promptpay_id`, payload สร้างที่ `app/lib/pif/promptpay.ts`) แสดงในหน้ารับชำระเมื่อเลือกช่องทางแบบ qr + จอลูกค้า, แพ้ยาเลือกตัวยาจาก master-data (ผูก `ingredientId`), ตั้งค่า `pos/settings` (รูปแบบเลขที่เอกสาร + ดูตัวอย่างสด, ค่าตั้งสาขา/เครื่อง, เครื่องขาย, ช่องทางชำระ, ช่วงกะ, หัวใบเสร็จ, ปุ่มลัด, ชุดยา, ฉลากยา (แบบฉลาก + ตัวอย่างสด), ยาควบคุม (กฎต่อประเภทยา), แต้มสะสม (โปรแกรม + กฎ), ประวัติ), ใบเสร็จ 80 มม. `/print/pos-receipt/[id]` (ท้ายใบมีบาร์โค้ด Code 128 ของเลขที่บิล — ตัวเข้ารหัสเขียนเองที่ `app/lib/pif/barcode.tsx` ไม่ใช้ไลบรารี) — helper ใน `app/lib/pif/pos.tsx`; เมนูใช้ module code `pos` / `pos-sell` / `pos-bill` / `pos-set` (บทบาทที่ไม่ใช่ admin ต้องเพิ่มที่หน้า Module ของ core)
- ปุ่มแต่ละปุ่มซ่อน/แสดงตามบทบาทจาก `GET /svc/<service>/me` — API ตรวจสิทธิ์ซ้ำเองทุกครั้ง
- คืนสินค้า: แอปคนขับ (`/page/returns/driver`) ใช้ในมือถือได้ — ถ่ายรูปผ่าน `PhotoUpload`, ลายเซ็นผ่าน `SignaturePad`, รูปแสดงด้วย `AuthImage` (ดึงพร้อม token) ใน `app/lib/pif/returns-ui.tsx`
- PDF ใบสั่งซื้อ: `app/print/po/[poid]` (นอก `/page` ไม่มีเมนูติดตอนพิมพ์ ยังต้อง login) — ปุ่ม "พิมพ์ / PDF" ในหน้า PO
- กราฟรายเดือนใช้ `app/lib/pif/month-bars.tsx` (SVG ไม่ใช้ library)

## ระบบ 2 ภาษา (ไทย / อังกฤษ) — หน้าจัดซื้อ คลัง การเงิน คืนสินค้า ลิงก์ผู้แทน

- ข้อความในหน้าเหล่านี้เขียนเป็นภาษาไทยแล้วห่อด้วย `tr("…")` (`app/lib/pif/i18n.ts`); ค่าแทนที่ใช้ `{0}`, `{1}` เช่น `tr("พบ {0} รายการ", n)`
- คำแปลอังกฤษอยู่ที่ `app/lib/pif/i18n-en.json` (key = ข้อความไทย) — ยังไม่มีคำแปล = แสดงภาษาไทย
- ข้อความผิดพลาด/ป้ายที่มาจาก backend แปลตอนแสดงด้วย `trMsg(…)` (ใช้พจนานุกรมเดียวกัน + รูปแบบ "X ต้องกรอก" ฯลฯ)
- ปุ่มสลับภาษาอยู่ที่แถบบน และหัวหน้าลิงก์ผู้แทน; เก็บใน localStorage (`sangthong.lang`) ต่อเครื่อง, สลับแล้วโหลดหน้าใหม่
- **ห้ามห่อค่าที่ส่งให้ backend** (เช่น ช่องทางโปร, เหตุผลที่เป็นรหัส) — ส่งค่าไทยเดิม แปลเฉพาะ label
- เพิ่มข้อความใหม่: เขียน `tr("…")` แล้วรัน `node scripts/i18n-wrap.mjs --extract-only app config` เพื่อเพิ่ม key ว่างลงพจนานุกรม จากนั้นใส่คำแปล (หรือรัน `node scripts/i18n-wrap.mjs <ไฟล์>` เพื่อห่อข้อความไทยในไฟล์ให้อัตโนมัติ แล้วตรวจ diff)
- หน้าเดิมของระบบ (บิล รถ คนขับ ลูกค้า ฯลฯ) ยังเป็นภาษาเดิม
