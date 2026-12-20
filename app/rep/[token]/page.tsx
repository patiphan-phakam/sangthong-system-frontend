"use client";
// หน้าที่ผู้แทนเปิดจากลิงก์ (ไม่ต้อง login) — เนื้อหาอยู่ที่ app/lib/pif/rep-po-view.tsx (ใช้ร่วมกับระบบผู้แทน /partner)
import { useParams } from "next/navigation";
import { RepPoView } from "@/app/lib/pif/rep-po-view";

export default function RepPage() {
  const { token } = useParams() as { token: string };
  return <RepPoView token={token} />;
}
