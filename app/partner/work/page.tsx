"use client";
// งาน PO / ดีล: เลือกบริษัท·แผนก (ผูกไว้ 1 รายการ = เปิดงานเลย)
import { tr } from "@/app/lib/pif/i18n";
import { RightOutlined, ShopOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { Empty, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PartnerShell, useRepMe } from "../shell";
import { BRAND, PageHeader, Section } from "../ui";

function WorkIndex() {
  const { me } = useRepMe();
  const router = useRouter();
  useEffect(() => {
    if (me?.reps.length === 1) router.replace(`/partner/work/${me.reps[0].repId}`);
  }, [me, router]);
  if (!me) return null;
  return (
    <>
      <PageHeader icon={<ShoppingCartOutlined />} title={tr("งาน PO / ดีล")} subtitle={tr("เลือกบริษัท / แผนกที่จะทำงาน")} />
      <Section>
        {!me.reps.length ? <Empty description={tr("ยังไม่ได้ผูก — ติดต่อร้าน")} /> : me.reps.map((r) => (
          <Link key={r.repId} href={`/partner/work/${r.repId}`} className="rep-tile" style={{ display: "flex", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, border: "1px solid #e8eeec", marginBottom: 10, color: BRAND.ink }}>
            <span style={{ width: 40, height: 40, borderRadius: 10, background: "#e6f3f0", color: BRAND.primary, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}><ShopOutlined /></span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{r.supplierName}</div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("แผนก")} {r.departmentName} · {r.repName}</Typography.Text>
            </div>
            <RightOutlined style={{ color: BRAND.muted }} />
          </Link>
        ))}
      </Section>
    </>
  );
}

export default function Page() {
  return <PartnerShell><WorkIndex /></PartnerShell>;
}
