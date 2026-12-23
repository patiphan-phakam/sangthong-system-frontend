// เดิมเป็นหน้าสินค้าที่คัดลอกมาแล้วทำค้างไว้ (ไม่โหลดข้อมูล + ปุ่ม Add สร้างสินค้าจริงได้) และไม่อยู่ในเมนู
// ปิดแล้ว (2026-12-23) — URL เดิมพาไปหน้ารายการโครง
import { redirect } from "next/navigation";

export default function ReportFramePage() {
  redirect("/page/frame/list");
}
