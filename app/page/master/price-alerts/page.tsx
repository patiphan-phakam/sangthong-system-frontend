"use client";
// แจ้งเตือนราคา: ขาย/ตั้งราคาต่ำกว่าต้นทุนเฉลี่ย, ราคาพิเศษแพงกว่าราคาปกติ — ระบบบันทึกเอง ผู้รับผิดชอบกด "รับทราบ"
import { tr } from "@/app/lib/pif/i18n";
import { CheckOutlined } from "@ant-design/icons";
import { Button, Select, Space, Switch, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { ALERT_KIND, fmtMoney, PRICE_SOURCE } from "@/app/lib/pif/master";
import { PageCard } from "@/app/lib/pif/page-card";

const REF: Record<string, string> = { PRICE_SETUP: tr("ตอนตั้งราคา"), BILL: tr("บิลขาย"), ORDER: tr("คำสั่งซื้อ") };

export default function PriceAlertsPage() {
  const api = usePif();
  const { can } = usePerms("master");
  const [all, setAll] = useState(false);
  const [kind, setKind] = useState<string>();
  const list = useLoad<any[]>(() => (api.ready ? api.master.get("/price-alerts", { params: { open: all ? "false" : undefined, kind } }) : null), [api, all, kind]);
  const ack = async (id: string) => (await run(api.master.post(`/price-alerts/${id}/ack`), tr("รับทราบแล้ว"))) && list.reload();

  return (
    <div>
      <PageCard title={tr("แจ้งเตือนราคา")}>
        <Space wrap>
          <Select allowClear placeholder={tr("ทุกประเภท")} style={{ width: 240 }} value={kind} onChange={setKind} options={Object.entries(ALERT_KIND).map(([k, v]) => ({ value: k, label: v.label }))} />
          <Switch checked={all} onChange={setAll} /> <Typography.Text>{tr("แสดงที่รับทราบแล้วด้วย")}</Typography.Text>
        </Space>
        <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
          {tr("เทียบราคาก่อน VAT ต่อหน่วยฐาน กับต้นทุนเฉลี่ยจากระบบคลัง (สินค้าที่ยังไม่ผูกรหัสระบบหลังบ้าน หรือยังไม่มีต้นทุน จะไม่เตือน)")}
        </Typography.Paragraph>
      </PageCard>
      <PageCard title={tr("{0} รายการ", list.data?.length ?? 0)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          size="small"
          loading={list.loading}
          dataSource={list.data || []}
          pagination={{ pageSize: 20 }}
          columns={[
            { title: tr("เมื่อ"), render: (_, r: any) => dateTime(r.createdAt) },
            { title: tr("ประเภท"), render: (_, r: any) => <Tag color={ALERT_KIND[r.kind]?.color}>{ALERT_KIND[r.kind]?.label || r.kind}</Tag> },
            { title: tr("สินค้า"), render: (_, r: any) => { const p = r.productUnit?.product; return <Link href={`/page/master/products/${p?.id}`}>{p?.code} · {p?.nameTh}</Link>; } },
            { title: tr("หน่วย"), render: (_, r: any) => r.productUnit?.uom?.nameTh },
            { title: tr("ลูกค้า"), render: (_, r: any) => (r.customer ? `${r.customer.code} · ${r.customer.displayName}` : "-") },
            { title: tr("ที่มาราคา"), render: (_, r: any) => PRICE_SOURCE[r.priceSource] || r.priceSource },
            { title: tr("ราคา/หน่วยฐาน"), align: "right", render: (_, r: any) => fmtMoney(r.pricePerBase) },
            { title: tr("ทุน/หน่วยฐาน"), align: "right", render: (_, r: any) => <Typography.Text type={r.kind === "below_cost" ? "danger" : undefined}>{fmtMoney(r.costPerBase)}</Typography.Text> },
            { title: tr("จาก"), render: (_, r: any) => `${REF[r.refType] || r.refType || "-"}${r.refType && r.refType !== "PRICE_SETUP" && r.refId ? ` ${r.refId}` : ""}` },
            {
              title: "",
              render: (_, r: any) =>
                r.ackAt ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("รับทราบ {0} · {1}", r.ackBy, dateTime(r.ackAt))}</Typography.Text> : can("price_alert.ack") && <Button size="small" icon={<CheckOutlined />} onClick={() => ack(r.id)}>{tr("รับทราบ")}</Button>,
            },
          ]}
        />
      </PageCard>
    </div>
  );
}
