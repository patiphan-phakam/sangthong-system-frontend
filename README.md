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
```

เบราว์เซอร์เรียก service ใหม่ผ่าน `/svc/<purchasing|inventory|finance|returns>/...` ซึ่ง Next ส่งต่อให้ (rewrites ใน `next.config.js`) — ไม่ต้องเปิด CORS ที่ service

## เมนูจัดซื้อ / คลังสินค้า / การเงิน / คืนสินค้า

หน้าอยู่ที่ `app/page/{purchasing,inventory,finance,returns}` ใช้ helper ร่วมใน `app/lib/pif/` (API + token, ชื่อสินค้า/หน่วยจาก core, ผู้ขาย, ข้อความไทย)

- เมนูแสดงตาม module ของ core: `pc*` (จัดซื้อ — รวม `pc-sr` รายงานยอดขาย, `pc-pm` โปรโมชั่น, `pc-au` ประวัติการทำงาน, `pc-st` ตั้งค่า), `iv*` (คลัง), `fn*` (การเงิน), `rt*` (คืนสินค้า: `rt-ov` ภาพรวม, `rt-dr` แอปคนขับ, `rt-in` รับเข้าและตรวจ, `rt-sr` ส่งคืนบริษัท, `rt-cn` CN ลูกค้า, `rt-cs` ค้นหา) — ดู `groupRolesConfig` ใน `config/menu.tsx`; ผู้ใช้ที่มี module `admin` เห็นทั้งหมด **ก่อนเปิดให้คนอื่นใช้ ต้องเพิ่ม module เหล่านี้ในตาราง `module` ของ core**
- ปุ่มแต่ละปุ่มซ่อน/แสดงตามบทบาทจาก `GET /svc/<service>/me` — API ตรวจสิทธิ์ซ้ำเองทุกครั้ง
- คืนสินค้า: แอปคนขับ (`/page/returns/driver`) ใช้ในมือถือได้ — ถ่ายรูปผ่าน `PhotoUpload`, ลายเซ็นผ่าน `SignaturePad`, รูปแสดงด้วย `AuthImage` (ดึงพร้อม token) ใน `app/lib/pif/returns-ui.tsx`
- PDF ใบสั่งซื้อ: `app/print/po/[poid]` (นอก `/page` ไม่มีเมนูติดตอนพิมพ์ ยังต้อง login) — ปุ่ม "พิมพ์ / PDF" ในหน้า PO
- กราฟรายเดือนใช้ `app/lib/pif/month-bars.tsx` (SVG ไม่ใช้ library)
