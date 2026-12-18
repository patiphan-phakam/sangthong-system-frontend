"use client";
// เมนูสินค้าเดิม (ตาราง core: product / product_unit / product_barcode / product_type / shelf_product)
// VAL-0011 P-02 (2026-12-16): ข้อมูลหลัก (master-data) เป็นต้นฉบับสินค้าแล้ว — master-data ส่งชื่อ หน่วย บาร์โค้ด จุดวางขาย กลับตารางเหล่านี้เอง
// (PUT core /api/product-sync/:proId) จึงห้ามแก้ที่นี่ (จะถูกทับ) — เก็บหน้าไว้ดูอ่านอย่างเดียวระหว่างเปลี่ยนผ่าน แล้วค่อยซ่อน
// shelf_product = จุดวางสินค้าขายหน้าร้าน (คนละเรื่องกับจุดวางในคลังของ inventory) → ย้ายไป "ข้อมูลหลัก → จุดวางขายหน้าร้าน"
import { tr } from "@/app/lib/pif/i18n";
import { Alert } from "antd";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LegacyProductsLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname() || "";
  const shelf = path.includes("/product-shelf");
  return (
    <div>
      <Alert
        type="warning"
        showIcon
        style={{ margin: "0 0 12px" }}
        message={tr("ข้อมูลสินค้าชุดเดิม — ดูอย่างเดียว ห้ามแก้ที่นี่")}
        description={
          <span>
            {tr("ตั้งแต่ 16 ธ.ค. 2569 ข้อมูลหลักเป็นต้นฉบับสินค้า แล้วส่งมาทับตารางเดิมนี้เอง — ที่แก้ในหน้านี้จะถูกทับ · แก้ที่ ")}
            {shelf ? (
              <Link href="/page/master/shelves">{tr("ข้อมูลหลัก → จุดวางขายหน้าร้าน")}</Link>
            ) : (
              <Link href="/page/master/products">{tr("ข้อมูลหลัก → สินค้า หน่วย ราคา")}</Link>
            )}
          </span>
        }
      />
      {children}
    </div>
  );
}
