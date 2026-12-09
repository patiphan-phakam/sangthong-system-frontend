"use client";
// ประวัติการทำงานของข้อมูลหลักทั้งหมด (ใคร ทำอะไร เมื่อไร) — แก้/ลบไม่ได้ · ต้องมีสิทธิ์ audit.view
import { tr } from "@/app/lib/pif/i18n";
import { PrinterOutlined } from "@ant-design/icons";
import { Button, DatePicker, Input, Result, Select, Space, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { AUDIT_ENTITY, AuditTable } from "@/app/lib/pif/audit-history";
import { PageCard } from "@/app/lib/pif/page-card";

export default function MasterAuditPage() {
  const api = usePif();
  const { can, loaded } = usePerms("master");
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(7, "day"), dayjs()]);
  const [entity, setEntity] = useState<string>();
  const [actor, setActor] = useState<string>();
  const [q, setQ] = useState<string>();
  const [page, setPage] = useState(1);
  const ok = loaded && can("audit.view");
  const facets = useLoad<{ actors: string[]; entities: string[] }>(() => (api.ready && ok ? api.master.get("/audit/facets") : null), [api, ok]);
  const { data, loading } = useLoad<{ total: number; rows: any[] }>(
    () => (api.ready && ok ? api.master.get("/audit", { params: { from: range[0].startOf("day").toISOString(), to: range[1].endOf("day").toISOString(), entity, actor, q, take: 100, skip: (page - 1) * 100 } }) : null),
    [api, ok, range, entity, actor, q, page]
  );
  if (loaded && !ok) return <Result status="403" title={tr("ไม่มีสิทธิ์ดูประวัติการทำงาน")} />;
  const reset = (f: () => void) => { setPage(1); f(); };

  return (
    <div>
      <style>{`@media print { .ant-layout-sider, .ant-layout-header, .no-print { display: none !important; } .ant-layout-content { margin: 0 !important; padding: 0 !important; } }`}</style>
      <PageCard title={tr("ประวัติการทำงาน (ข้อมูลหลัก)")} extra={<Button className="no-print" icon={<PrinterOutlined />} onClick={() => window.print()}>{tr("พิมพ์")}</Button>}>
        <Space wrap className="no-print">
          <DatePicker.RangePicker value={range} allowClear={false} format="DD/MM/YYYY" onChange={(v) => v && v[0] && v[1] && reset(() => setRange([v[0]!, v[1]!]))} />
          <Select allowClear placeholder={tr("ทุกเรื่อง")} style={{ width: 170 }} value={entity} onChange={(v) => reset(() => setEntity(v))} options={(facets.data?.entities || []).map((value) => ({ value, label: AUDIT_ENTITY[value]?.[0] || value }))} />
          <Select allowClear showSearch placeholder={tr("ทุกคน")} style={{ width: 150 }} value={actor} onChange={(v) => reset(() => setActor(v))} options={(facets.data?.actors || []).map((a) => ({ value: a, label: a }))} />
          <Input.Search allowClear placeholder={tr("การกระทำ เช่น ปักหมุด, ตั้งราคา")} style={{ width: 260 }} onSearch={(v) => reset(() => setQ(v.trim() || undefined))} />
        </Space>
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
          {range[0].format("DD/MM/YYYY")} – {range[1].format("DD/MM/YYYY")} · {tr("{0} รายการ", data?.total ?? 0)} · {tr("ประวัติแก้/ลบไม่ได้")}
        </Typography.Paragraph>
      </PageCard>
      <PageCard title={tr("รายการ")}>
        <AuditTable showScope rows={data?.rows || []} loading={loading} pagination={{ current: page, pageSize: 100, total: data?.total || 0, onChange: setPage, showSizeChanger: false }} />
      </PageCard>
    </div>
  );
}
