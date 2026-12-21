"use client";
// งานของเซลล์ 1 คน (บริษัท/แผนก): PO + ของคืน + ข้อเสนอ / ดีลสินค้า — หน้าจอชุดเดียวกับลิงก์เดิม แต่เรียกผ่านระบบผู้แทน
import { tr } from "@/app/lib/pif/i18n";
import { partnerToken } from "@/app/lib/pif/rep-api";
import { RepDealsView } from "@/app/lib/pif/rep-deals-view";
import { RepPoView } from "@/app/lib/pif/rep-po-view";
import { ShoppingCartOutlined } from "@ant-design/icons";
import { Button, Result, Segmented } from "antd";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PartnerShell, useRepMe } from "../../shell";
import { PageHeader } from "../../ui";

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
      <PageHeader icon={<ShoppingCartOutlined />} title={g.supplierName} subtitle={`${tr("แผนก")} ${g.departmentName} · ${g.repName}`} extra={me && me.reps.length > 1 ? <Link href="/partner/work"><Button>{tr("เปลี่ยนบริษัท")}</Button></Link> : undefined} />
      <div style={{ marginBottom: 12, overflowX: "auto" }}>
        <Segmented size="large" value={tab} onChange={(v) => router.replace(`/partner/work/${repId}${v === "deals" ? "?tab=deals" : ""}`)} options={[{ value: "po", label: tr("ใบสั่งซื้อ / ของคืน / ข้อเสนอ") }, { value: "deals", label: tr("ดีลสินค้า") }]} />
      </div>
      {tab === "po" ? <RepPoView token={token} embedded /> : <RepDealsView token={token} embedded />}
    </>
  );
}

export default function Page() {
  return <PartnerShell><Suspense><Work /></Suspense></PartnerShell>;
}
