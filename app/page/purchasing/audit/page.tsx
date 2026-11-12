"use client";
// ประวัติการทำงานทุกการกระทำของระบบจัดซื้อ (spec 5.2, SRC-0055) — แก้/ลบไม่ได้ (trigger ใน DB) · พิมพ์ได้
import { PrinterOutlined } from "@ant-design/icons";
import { Button, DatePicker, Input, Select, Space, Table, Tag, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime, isoDay } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";

const ENTITY: Record<string, [string, string]> = {
  PO: ["ใบสั่งซื้อ", "blue"], GRN: ["ใบรับ", "green"], RJ: ["ไม่รับ/ตีกลับ", "red"], DEAL: ["ดีล", "purple"], PROMO: ["โปร", "orange"],
  SUPPLIER: ["ผู้ขาย", "cyan"], PRODUCT_SETTING: ["ตั้งค่าสินค้า", "geekblue"], SETTING: ["ค่าตั้ง", "magenta"], REP_LINK: ["ลิงก์ผู้แทน", "gold"], DEPARTMENT: ["แผนก", "cyan"], REP: ["ผู้แทน", "gold"], REBATE: ["เป้ายอดซื้อ", "lime"],
};

function detailText(d: any): string {
  if (!d || typeof d !== "object") return "";
  const parts: string[] = [];
  if (d.reason) parts.push(`เหตุผล: ${d.reason}`);
  if (d.from && d.to) parts.push(`${d.from} → ${d.to}`);
  if (d.lines !== undefined && typeof d.lines === "number") parts.push(`${d.lines} รายการ`);
  if (d.grnNo) parts.push(d.grnNo);
  if (d.poNo) parts.push(d.poNo);
  if (d.note) parts.push(d.note);
  if (d.approved !== undefined && d.now !== undefined) parts.push(`อนุมัติ ${d.approved} → ${d.now}`);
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
      <PageCard title="ประวัติการทำงาน (ระบบจัดซื้อ)" extra={<Button className="no-print" icon={<PrinterOutlined />} onClick={() => window.print()}>พิมพ์</Button>}>
        <Space wrap className="no-print">
          <DatePicker.RangePicker value={range} allowClear={false} format="DD/MM/YYYY" onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])} />
          <Select allowClear placeholder="ทุกเอกสาร" style={{ width: 170 }} value={entity} onChange={setEntity} options={Object.entries(ENTITY).map(([value, [label]]) => ({ value, label }))} />
          <Select allowClear placeholder="ทุกคน" style={{ width: 150 }} value={actor} onChange={setActor} options={[...actors, ...(actor && !actors.includes(actor) ? [actor] : [])].map((a) => ({ value: a, label: a === "system" ? "ระบบ (อัตโนมัติ)" : a }))} />
          <Input.Search allowClear placeholder="เลขเอกสาร เช่น PO-2026-000004" style={{ width: 260 }} onSearch={(v) => setRef(v.trim() || undefined)} />
        </Space>
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
          {dayjs(range[0]).format("DD/MM/YYYY")} – {dayjs(range[1]).format("DD/MM/YYYY")} · {data?.length ?? 0} รายการ{(data?.length || 0) >= 2000 ? " (แสดง 2,000 รายการล่าสุด — แคบช่วงวันที่ลง)" : ""} · ประวัติแก้/ลบไม่ได้
        </Typography.Paragraph>
      </PageCard>
      <PageCard title="รายการ">
        <Table
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={data || []}
          pagination={{ pageSize: 100, showSizeChanger: false }}
          scroll={{ x: 900 }}
          columns={[
            { title: "เวลา", dataIndex: "at", width: 140, render: dateTime },
            { title: "ผู้ทำ", dataIndex: "actor", width: 110, render: (a) => (a === "system" ? <Tag>ระบบ</Tag> : a) },
            { title: "เอกสาร", width: 200, render: (_, r: any) => <><Tag color={ENTITY[r.entity]?.[1]}>{ENTITY[r.entity]?.[0] || r.entity}</Tag>{r.entityRef}</> },
            { title: "การกระทำ", dataIndex: "action", width: 220 },
            { title: "รายละเอียด", render: (_, r: any) => <Typography.Text type="secondary" style={{ fontSize: 12 }}>{detailText(r.detail)}</Typography.Text> },
          ]}
        />
      </PageCard>
    </div>
  );
}
