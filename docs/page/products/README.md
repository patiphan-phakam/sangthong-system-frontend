# สินค้า (ระบบเดิม) — `/page/products/*`

หน้าแก้ตาราง core เดิมโดยตรง: `product`, `product_unit`, `product_barcode`, `product_type`, `shelf_product` (ผ่าน `api/product*`, `api/shelf-product` ของ core)

**ช่วงเปลี่ยนผ่าน (2026-12-16, รอ VPACK-011):** ข้อมูลหลักของสินค้าอยู่ที่ master-data (`/page/master/products`) ซึ่งยังไม่เขียนกลับ core — หน้าตรวจบิล/เบิกของเดิมยังใช้ตาราง core จึงยังไม่ซ่อนเมนูนี้ · `app/page/products/layout.tsx` ขึ้นป้ายเตือนทุกหน้าว่าแก้ที่นี่ไม่ไปถึงระบบใหม่

`shelf_product` = **จุดวางสินค้าขายหน้าร้าน** (วางอยู่ชั้นไหน — ใช้เรียงลำดับตอนตรวจบิล/เบิกของ) คนละเรื่องกับจุดวางในคลัง (`/page/inventory/locations`) · ยังไม่มีในระบบใหม่ ป้ายหน้านี้จึงบอกให้แก้ได้ตามปกติ
