"use client";
// รายงานขายหน้าร้าน — ยอดตามวัน/เดือน/ชั่วโมง/วันในสัปดาห์/พนักงาน/เครื่อง/กะ/ลูกค้า/ช่องทางชำระ/สินค้า (สิทธิ์ pos.report)
// วันที่ = วันที่ชำระ (เวลาไทย) · บิลยกเลิกไม่รวมในยอด แสดงแยก · ทุน = ทุนเฉลี่ย ณ ตอนขาย (ก่อน VAT)
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Col, DatePicker, Input, Row, Segmented, Select, Space, Statistic, Table, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useState } from "react";
import { useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { baht } from "@/app/lib/pif/pos";

const GROUPS = [
  { value: "day", label: "วัน" }, { value: "month", label: "เดือน" }, { value: "hour", label: "ชั่วโมง" }, { value: "weekday", label: "วันในสัปดาห์" },
  { value: "seller", label: "พนักงาน" }, { value: "terminal", label: "เครื่อง" }, { value: "shift", label: "กะ" }, { value: "customer", label: "ลูกค้า" },
  { value: "method", label: "ช่องทางชำระ" }, { value: "product", label: "สินค้า" },
];
const WEEKDAY = ["", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];
const PRESETS: { label: string; value: [Dayjs, Dayjs] }[] = [
  { label: "วันนี้", value: [dayjs(), dayjs()] },
  { label: "เมื่อวาน", value: [dayjs().subtract(1, "day"), dayjs().subtract(1, "day")] },
  { label: "7 วันล่าสุด", value: [dayjs().subtract(6, "day"), dayjs()] },
  { label: "เดือนนี้", value: [dayjs().startOf("month"), dayjs()] },
  { label: "เดือนที่แล้ว", value: [dayjs().subtract(1, "month").startOf("month"), dayjs().subtract(1, "month").endOf("month")] },
];
const csvCell = (v: any) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export default function PosReports() {
  const api = usePif();
  const { can, loaded } = usePerms("sales");
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs(), dayjs()]);
  const [groupBy, setGroupBy] = useState("day");
  const [terminalId, setTerminalId] = useState<string | undefined>();
  const [seller, setSeller] = useState("");
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup") : null), [api]);
  const rep = useLoad<any>(
    () => (api.ready && can("pos.report") ? api.sales.get("/reports/sales", { params: { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD"), groupBy, terminalId, seller: seller.trim() || undefined } }) : null),
    [api, range, groupBy, terminalId, seller, loaded]
  );
  if (loaded && !can("pos.report")) return <PageCard title={tr("รายงานขายหน้าร้าน")}><Typography.Text type="secondary">{tr("ไม่มีสิทธิ์ดูรายงานขายหน้าร้าน")}</Typography.Text></PageCard>;
  const d = rep.data;
  const t = d?.totals || {};
  const label = (r: any) => (groupBy === "weekday" ? tr(WEEKDAY[Number(r.key)] || r.key) : groupBy === "hour" ? `${r.key}:00–${r.key}:59` : r.label === "ลูกค้าทั่วไป" ? tr("ลูกค้าทั่วไป") : r.label);
  const money = (v: any) => (v === undefined ? "" : baht(v));
  const isProduct = groupBy === "product";
  const isMethod = groupBy === "method";
  const cols: any[] = [
    { title: tr(GROUPS.find((g) => g.value === groupBy)?.label || ""), render: (_: any, r: any) => (isProduct ? <span>{r.label} <Typography.Text type="secondary">{r.code}</Typography.Text></span> : groupBy === "shift" && r.key !== "-" ? <a onClick={() => window.open(`/print/pos-shift/${r.key}`, "_blank", "width=420,height=700")}>{label(r)}</a> : label(r)) },
    { title: tr("บิล"), dataIndex: "bills", align: "right", width: 70 },
    ...(isProduct ? [{ title: tr("จำนวน (หน่วยฐาน)"), dataIndex: "qtyBase", align: "right", width: 110 }] : []),
    { title: isProduct ? tr("ยอด (ก่อนส่วนลดท้ายบิล)") : tr("ยอดขาย"), dataIndex: "total", align: "right", render: money },
    ...(!isMethod && !isProduct ? [{ title: tr("VAT"), dataIndex: "vat", align: "right", render: money }] : []),
    ...(!isMethod ? [{ title: tr("ยอดก่อน VAT"), dataIndex: "net", align: "right", render: money }] : []),
    ...(!isMethod ? [{ title: tr("ส่วนลด"), dataIndex: "discount", align: "right", render: money }] : []),
    ...(!isMethod && !isProduct ? [{ title: tr("ลดจากแต้ม"), dataIndex: "pointsDiscount", align: "right", render: money }] : []),
    ...(!isMethod ? [{ title: tr("ทุน"), dataIndex: "cost", align: "right", render: (v: any, r: any) => <span>{money(v)}{r.costMissing ? " *" : ""}</span> }, { title: tr("กำไรขั้นต้น"), dataIndex: "profit", align: "right", render: (v: any) => <span style={{ color: v < 0 ? "#cf1322" : undefined }}>{money(v)}</span> }] : []),
    ...(!isProduct && !isMethod ? [{ title: tr("เฉลี่ย/บิล"), dataIndex: "avgBill", align: "right", render: money }] : []),
    ...(!isProduct ? [{ title: tr("ยกเลิก"), render: (_: any, r: any) => (r.voided ? `${r.voided} · ${baht(r.voidedTotal)}` : "-"), align: "right" }] : []),
  ];
  const exportCsv = () => {
    const data = d?.rows || [];
    const head = cols.map((c) => (typeof c.title === "string" ? c.title : ""));
    const keys = ["label", "bills", ...(isProduct ? ["qtyBase"] : []), "total", ...(!isMethod && !isProduct ? ["vat"] : []), ...(!isMethod ? ["net", "discount"] : []), ...(!isMethod && !isProduct ? ["pointsDiscount"] : []), ...(!isMethod ? ["cost", "profit"] : []), ...(!isProduct && !isMethod ? ["avgBill"] : []), ...(!isProduct ? ["voided"] : [])];
    const lines = [head.join(","), ...data.map((r: any) => keys.map((k) => csvCell(k === "label" ? (isProduct ? `${r.code} ${r.label}` : label(r)) : k === "voided" ? `${r.voided} / ${r.voidedTotal}` : r[k])).join(","))];
    const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pos-${groupBy}-${d.from}_${d.to}.csv`;
    a.click();
  };
  return (
    <PageCard title={tr("รายงานขายหน้าร้าน")} extra={<Space><Button icon={<PrinterOutlined />} onClick={() => window.print()}>{tr("พิมพ์")}</Button><Button icon={<DownloadOutlined />} disabled={!d?.rows?.length} onClick={exportCsv}>CSV</Button></Space>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker.RangePicker value={range} allowClear={false} format="DD/MM/YYYY" onChange={(v) => v && setRange(v as [Dayjs, Dayjs])} presets={PRESETS.map((p) => ({ label: tr(p.label), value: p.value }))} />
        <Select allowClear placeholder={tr("ทุกเครื่อง")} style={{ width: 180 }} value={terminalId} onChange={setTerminalId} options={(setup.data?.terminals || []).map((x: any) => ({ value: x.id, label: `${x.code} ${x.name}` }))} />
        <Input.Search allowClear placeholder={tr("พนักงาน (ชื่อผู้ใช้)")} style={{ width: 200 }} onSearch={setSeller} />
      </Space>
      <div style={{ marginBottom: 12, overflowX: "auto" }}>
        <Segmented value={groupBy} onChange={(v) => setGroupBy(String(v))} options={GROUPS.map((g) => ({ value: g.value, label: tr(g.label) }))} />
      </div>
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col xs={12} md={4}><Card size="small"><Statistic title={tr("ยอดขาย")} value={t.total ?? 0} precision={2} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title={tr("จำนวนบิล")} value={t.bills ?? 0} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title={tr("เฉลี่ย/บิล")} value={t.avgBill ?? (t.bills ? (t.total || 0) / t.bills : 0)} precision={2} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title={tr("กำไรขั้นต้น")} value={t.profit ?? 0} precision={2} valueStyle={{ color: (t.profit ?? 0) < 0 ? "#cf1322" : undefined }} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title={tr("ส่วนลดรวม")} value={(t.discount ?? 0) + (t.pointsDiscount ?? 0)} precision={2} /></Card></Col>
        <Col xs={12} md={4}><Card size="small"><Statistic title={tr("บิลยกเลิก")} value={t.voided ?? 0} suffix={t.voidedTotal ? <span style={{ fontSize: 13 }}>({baht(t.voidedTotal)})</span> : null} /></Card></Col>
      </Row>
      {isMethod && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("ยอดตามช่องทางชำระ = เงินที่ตัดบิล (เงินสดไม่รวมเงินทอน) — กำไร/ทุนดูที่มุมมองอื่น")} />}
      {isProduct && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("ยอดรายสินค้า = หลังส่วนลดรายแถว ยังไม่หักส่วนลดท้ายบิล/แต้ม จึงอาจมากกว่ายอดขายรวมเล็กน้อย")} />}
      {t.costMissing && <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{tr("* มีรายการที่ไม่มีทุนเฉลี่ยตอนขาย (คลังยังไม่มีต้นทุน) — นับทุนเป็น 0 กำไรจึงสูงกว่าจริง")}</Typography.Paragraph>}
      <Table size="small" rowKey="key" loading={rep.loading} dataSource={d?.rows || []} columns={cols} pagination={{ pageSize: 100, hideOnSinglePage: true }} scroll={{ x: true }}
        summary={() => d?.rows?.length ? (
          <Table.Summary.Row style={{ fontWeight: 600 }}>
            {cols.map((c, i) => <Table.Summary.Cell key={i} index={i} align={c.align}>{i === 0 ? tr("รวม") : c.dataIndex === "bills" ? t.bills : c.dataIndex === "qtyBase" ? t.qtyBase : c.dataIndex && t[c.dataIndex] !== undefined ? baht(t[c.dataIndex]) : !c.dataIndex && !isProduct && t.voided !== undefined ? `${t.voided} · ${baht(t.voidedTotal)}` : ""}</Table.Summary.Cell>)}
          </Table.Summary.Row>
        ) : null} />
    </PageCard>
  );
}
