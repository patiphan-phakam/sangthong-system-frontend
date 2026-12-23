"use client";
// บัญชีการขายยาควบคุม (ใช้ทำ ขย.) — สิทธิ์ control.report · ข้อมูลบันทึกตอนชำระ แก้/ลบไม่ได้ · บิลที่ยกเลิกยังแสดง (มีป้าย)
import { tr } from "@/app/lib/pif/i18n";
import { Button, DatePicker, Input, Select, Space, Table, Tag, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { LEGAL_CLASS_TAG } from "@/app/lib/pif/pos-pharmacy";
import { tableEmpty } from "@/app/lib/pif/table-ui";
import { NoAccess } from "@/app/lib/pif/load-state";

export default function ControlledSales() {
  const api = usePif();
  const { can, loaded } = usePerms("sales");
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf("month"), dayjs()]);
  const [cls, setCls] = useState<string | undefined>();
  const [q, setQ] = useState("");
  const classes = useLoad<any>(() => (api.ready ? api.master.get("/ref/legal-class") : null), [api]);
  const rows = useLoad<any[]>(
    () => (api.ready && can("control.report") ? api.sales.get("/controlled-sales", { params: { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD"), legalClass: cls, q: q.trim() || undefined } }) : null),
    [api, range, cls, q, loaded]
  );
  const clsList = Array.isArray(classes.data) ? classes.data : classes.data?.rows || [];
  const clsName = (c: string) => clsList.find((x: any) => x.code === c)?.nameTh || c;
  if (loaded && !can("control.report")) return <PageCard title={tr("บัญชีการขายยาควบคุม (ขย.)")}><NoAccess what={tr("บัญชีการขายยาควบคุม")} perm="control.report" /></PageCard>;
  return (
    <PageCard title={tr("บัญชีการขายยาควบคุม (ขย.)")} extra={<Link href="/page/pos"><Button>{tr("กลับหน้าขาย")}</Button></Link>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker.RangePicker value={range} allowClear={false} onChange={(v) => v && setRange(v as [Dayjs, Dayjs])} format="DD/MM/YYYY" />
        <Select allowClear placeholder={tr("ทุกประเภทยา")} style={{ width: 260 }} value={cls} onChange={setCls} options={clsList.map((c: any) => ({ value: c.code, label: c.nameTh }))} />
        <Input.Search allowClear placeholder={tr("ชื่อยา / รหัส / ผู้ซื้อ / เลขที่บิล")} style={{ width: 280 }} onSearch={setQ} />
        <Typography.Text type="secondary">{tr("{0} รายการ", rows.data?.length || 0)}</Typography.Text>
      </Space>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={rows.loading} dataSource={rows.data || []} pagination={{ pageSize: 50, hideOnSinglePage: true }}
        locale={tableEmpty(rows, q || cls ? tr("ไม่พบรายการตามเงื่อนไขนี้ — ลองล้างคำค้นหรือประเภทยา") : tr("ไม่มีการขายยาควบคุมในช่วงวันที่นี้"))}
        columns={[
          { title: tr("วันที่"), dataIndex: "at", render: dateTime, width: 130 },
          { title: tr("เลขที่บิล"), dataIndex: "docNo", render: (v, r: any) => <span>{v} {r.sale?.status === "voided" && <Tag color="red">{tr("ยกเลิก {0}", r.sale.voidDocNo)}</Tag>}</span> },
          { title: tr("ประเภทยา"), dataIndex: "legalClass", render: (v) => <Tag color={LEGAL_CLASS_TAG[v]}>{clsName(v)}</Tag> },
          { title: tr("ยา"), render: (_, r: any) => <span>{r.name} <Typography.Text type="secondary">{r.productCode}</Typography.Text></span> },
          { title: tr("จำนวน"), render: (_, r: any) => `${r.qty} ${r.unitName}`, align: "right" },
          { title: tr("ผู้ซื้อ"), render: (_, r: any) => [r.buyerName, r.buyerIdNo].filter(Boolean).join(" · ") || "-" },
          { title: tr("เหตุผล/อาการ"), dataIndex: "reason", render: (v) => v || "-" },
          { title: tr("เภสัชกรผู้จ่าย"), dataIndex: "pharmacist", render: (v) => v || "-" },
          { title: tr("ผู้ขาย"), dataIndex: "by" },
        ]} />
    </PageCard>
  );
}
