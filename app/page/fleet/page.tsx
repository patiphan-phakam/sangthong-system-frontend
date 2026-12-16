import { redirect } from "next/navigation";

// /page/fleet → ภาพรวม (เมนูย่อยใช้ key fleet/overview ไม่ให้ซ้ำกับกลุ่ม)
export default function FleetIndex() {
  redirect("/page/fleet/overview");
}
