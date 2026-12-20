"use client";
// งานของเซลล์ 1 คน (บริษัท/แผนก): PO + ของคืน + ข้อเสนอ / ดีลสินค้า — หน้าจอชุดเดียวกับลิงก์เดิม แต่เรียกผ่านระบบผู้แทน
import { tr } from "@/app/lib/pif/i18n";
import { partnerToken } from "@/app/lib/pif/rep-api";
import { RepDealsView } from "@/app/lib/pif/rep-deals-view";
import { RepPoView } from "@/app/lib/pif/rep-po-view";
import { Result, Segmented, Space, Typography } from "antd";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PartnerShell, useRepMe } from "../../shell";

function Work() {
  const { repId } = useParams() as { repId: string };
  const tab = useSearchParams().get("tab") === "deals" ? "deals" : "po";
  const router = useRouter();
  const { me } = useRepMe();
  const g = me?.reps.find((r) => r.repId === repId);
  if (!g) return <Result status="404" title={tr("ไม่พบงานนี้")} />;
  const token = partnerToken(repId);
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>{g.supplierName}</Typography.Title>
        <Typography.Text type="secondary">{tr("แผนก")} {g.departmentName} · {g.repName}</Typography.Text>
        <Segmented value={tab} onChange={(v) => router.replace(`/partner/work/${repId}${v === "deals" ? "?tab=deals" : ""}`)} options={[{ value: "po", label: tr("ใบสั่งซื้อ / ของคืน / ข้อเสนอ") }, { value: "deals", label: tr("ดีลสินค้า") }]} />
      </Space>
      {tab === "po" ? <RepPoView token={token} embedded /> : <RepDealsView token={token} embedded />}
    </>
  );
}

export default function Page() {
  return <PartnerShell><Suspense><Work /></Suspense></PartnerShell>;
}
