import { redirect } from "next/navigation";

// /page/hr → ลงเวลาของฉัน
export default function HrIndex() {
  redirect("/page/hr/punch");
}
