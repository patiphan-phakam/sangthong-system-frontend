"use client";
// ประวัติการทำงานทุกการกระทำของระบบจัดซื้อ (spec 5.2, SRC-0055) — แก้/ลบไม่ได้ (trigger ใน DB) · พิมพ์ได้
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { PrinterOutlined } from "@ant-design/icons";
import { Button, DatePicker, Input, Select, Space, Table, Tag, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime, isoDay } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";

const ENTITY: Record<string, [string, string]> = {
  PO: [tr("ใบสั่งซื้อ"), "blue"], GRN: [tr("ใบรับ"), "green"], RJ: [tr("ไม่รับ/ตีกลับ"), "red"], DEAL: [tr("ดีล"), "purple"], PROMO: [tr("โปร"), "orange"],
  SUPPLIER: [tr("ผู้ขาย"), "cyan"], PRODUCT_SETTING: [tr("ตั้งค่าสินค้า"), "geekblue"], SETTING: [tr("ค่าตั้ง"), "magenta"], REP_LINK: [tr("ลิงก์ผู้แทน"), "gold"], DEPARTMENT: [tr("แผนก"), "cyan"], REP: [tr("ผู้แทน"), "gold"], REBATE: [tr("เป้ายอดซื้อ"), "lime"],
};

function detailText(d: any): string {
  if (!d || typeof d !== "object") return "";
  const parts: string[] = [];
  if (d.reason) parts.push(tr("เหตุผล: {0}", d.reason));
  if (d.from && d.to) parts.push(`${d.from} → ${d.to}`);
  if (d.lines !== undefined && typeof d.lines === "number") parts.push(tr("{0} รายการ", d.lines));
  if (d.grnNo) parts.push(d.grnNo);
  if (d.poNo) parts.push(d.poNo);
  if (d.note) parts.push(d.note);
  if (d.approved !== undefined && d.now !== undefined) parts.push(tr("อนุมัติ {0} → {1}", d.approved, d.now));
  return parts.join(" · ");
}

export default function AuditPage() {
  const api = usePif();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(7, "day"), dayjs()]);
  const [entity, setEntity] = useState<string>();
  const [actor, setActor] = useState<string>();
  const [ref, setRef] = useState<string>();
  const { data, loading } = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/audit", { params: { from: isoDay(range[0]), to: isoDay(range[1]), entity, actor: actor || undefined, ref: ref || undefined, limit: 2000 } }) : null),
    [api, range, entity, actor, ref]
  );
  const actors = Array.from(new Set((data || []).map((x) => x.actor))).sort();

  return (
    <div>
      <style>{`@media print { .ant-layout-sider, .ant-layout-header, .no-print { display: none !important; } .ant-layout-content { margin: 0 !important; padding: 0 !important; } }`}</style>
      <PageCard title={tr("ประวัติการทำงาน (ระบบจัดซื้อ)")} extra={<Button className="no-print" icon={<PrinterOutlined />} onClick={() => window.print()}>{tr("พิมพ์")}</Button>}>
        <Space wrap className="no-print">
          <DatePicker.RangePicker value={range} allowClear={false} format="DD/MM/YYYY" onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])} />
          <Select allowClear placeholder={tr("ทุกเอกสาร")} style={{ width: 170 }} value={entity} onChange={setEntity} options={Object.entries(ENTITY).map(([value, [label]]) => ({ value, label }))} />
          <Select allowClear placeholder={tr("ทุกคน")} style={{ width: 150 }} value={actor} onChange={setActor} options={[...actors, ...(actor && !actors.includes(actor) ? [actor] : [])].map((a) => ({ value: a, label: a === "system" ? tr("ระบบ (อัตโนมัติ)") : a }))} />
          <Input.Search allowClear placeholder={tr("เลขเอกสาร เช่น PO-2026-000004")} style={{ width: 260 }} onSearch={(v) => setRef(v.trim() || undefined)} />
        </Space>
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
          {dayjs(range[0]).format("DD/MM/YYYY")} – {dayjs(range[1]).format("DD/MM/YYYY")} · {data?.length ?? 0}{" "}{tr("รายการ")}{(data?.length || 0) >= 2000 ? tr(" (แสดง 2,000 รายการล่าสุด — แคบช่วงวันที่ลง)") : ""}{" "}{tr("· ประวัติแก้/ลบไม่ได้")}</Typography.Paragraph>
      </PageCard>
      <PageCard title={tr("รายการ")}>
        <Table
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={data || []}
          pagination={{ pageSize: 100, showSizeChanger: false }}
          scroll={{ x: 900 }}
          columns={[
            { title: tr("เวลา"), dataIndex: "at", width: 140, render: dateTime },
            { title: tr("ผู้ทำ"), dataIndex: "actor", width: 110, render: (a) => (a === "system" ? <Tag>{tr("ระบบ")}</Tag> : a) },
            { title: tr("เอกสาร"), width: 200, render: (_, r: any) => <><Tag color={ENTITY[r.entity]?.[1]}>{ENTITY[r.entity]?.[0] || r.entity}</Tag>{r.entityRef}</> },
            { title: tr("การกระทำ"), dataIndex: "action", width: 220, render: (v: string) => trMsg(v) },
            { title: tr("รายละเอียด"), render: (_, r: any) => <Typography.Text type="secondary" style={{ fontSize: 12 }}>{detailText(r.detail)}</Typography.Text> },
          ]}
        />
      </PageCard>
    </div>
  );
}
