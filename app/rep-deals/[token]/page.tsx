"use client";
// หน้าที่ผู้แทนเปิดจากลิงก์ (ไม่ต้อง login) — เนื้อหาอยู่ที่ app/lib/pif/rep-deals-view.tsx (ใช้ร่วมกับระบบผู้แทน /partner)
import { useParams } from "next/navigation";
import { RepDealsView } from "@/app/lib/pif/rep-deals-view";

export default function RepDealsPage() {
  const { token } = useParams() as { token: string };
  return <RepDealsView token={token} />;
}
