"use client";
// เมนูสินค้าเดิม (ตาราง core: product / product_unit / product_barcode / product_type / shelf_product) — ช่วงเปลี่ยนผ่าน
// ข้อมูลหลักของสินค้าย้ายไป master-data ("ข้อมูลหลัก → สินค้า หน่วย ราคา") แต่ยังไม่เขียนกลับ core
// หน้าตรวจบิล/เบิกของเดิมยังใช้ตาราง core อยู่ จึงยังไม่ซ่อนเมนูนี้ — ขึ้นป้ายบอกว่าแก้ที่นี่ไม่ไปถึงระบบใหม่ (VPACK-011)
// shelf_product = จุดวางสินค้าขายหน้าร้าน (คนละเรื่องกับจุดวางในคลังของ inventory, SRC-0079) — ยังไม่มีในระบบใหม่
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
        type={shelf ? "info" : "warning"}
        showIcon
        style={{ margin: "0 0 12px" }}
        message={shelf ? tr("จุดวางสินค้าขายหน้าร้าน (ระบบเดิม)") : tr("ข้อมูลสินค้าชุดเดิม — กำลังย้ายไประบบข้อมูลหลัก")}
        description={
          shelf ? (
            tr("ใช้เรียงลำดับตอนตรวจบิล/เบิกของ · ยังไม่มีในระบบใหม่ แก้ที่หน้านี้ได้ตามปกติ")
          ) : (
            <span>
              {tr("ที่แก้ในหน้านี้ใช้กับหน้าตรวจบิล/เบิกของเดิมเท่านั้น ยังไม่ไปถึงระบบใหม่ (จัดซื้อ คลัง หน้าร้าน ราคา) — ข้อมูลหลักของสินค้าอยู่ที่ ")}
              <Link href="/page/master/products">{tr("ข้อมูลหลัก → สินค้า หน่วย ราคา")}</Link>
              {tr(" · กำลังทำให้สองที่ตรงกัน")}
            </span>
          )
        }
      />
      {children}
    </div>
  );
}
