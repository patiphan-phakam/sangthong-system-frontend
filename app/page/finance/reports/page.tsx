"use client";
// รายงานเจ้าหนี้ (2026-12-15): อายุหนี้, Statement รายผู้ขาย, แผนเงินจ่าย (ครบกำหนด + คาดการณ์จาก PO), PO ที่จะเป็นหนี้
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Descriptions, Empty, Segmented, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";

function csv(name: string, rows: any[][]) {
  const s = "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([s], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
}
const red = (v: number) => (v ? <span style={{ color: "#cf1322" }}>{money(v)}</span> : <Typography.Text type="secondary">-</Typography.Text>);

export default function FinanceReportsPage() {
  const [tab, setTab] = useState("aging");
  const [supplierId, setSupplierId] = useState<string>();
  return (
    <PageCard title={tr("รายงานเจ้าหนี้")}>
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: "aging", label: tr("อายุหนี้"), children: <Aging onStatement={(id) => { setSupplierId(id); setTab("statement"); }} /> },
          { key: "statement", label: tr("Statement รายผู้ขาย"), children: <Statement supplierId={supplierId} setSupplierId={setSupplierId} /> },
          { key: "plan", label: tr("แผนเงินจ่าย"), children: <CashPlan /> },
          { key: "forecast", label: tr("PO ที่จะเป็นหนี้"), children: <Forecast /> },
        ]}
      />
    </PageCard>
  );
}

// ---------- อายุหนี้ ----------
function Aging({ onStatement }: { onStatement: (id: string) => void }) {
  const api = usePif();
  const { byId } = useSuppliers();
  const [asOf, setAsOf] = useState(dayjs());
  const [view, setView] = useState<"due" | "month">("due");
  const r = useLoad<any>(() => (api.ready ? api.finance.get("/reports/aging", { params: { asOf: asOf.format("YYYY-MM-DD") } }) : null), [api, asOf.format("YYYY-MM-DD")]);
  const d = r.data;
  const name = (id: string) => (byId[id] ? `${byId[id].code} · ${byId[id].name}` : id);
  // view due = ตามวันเกินกำหนด · month = อายุบิลนับจากวันที่บิล 1 / 2 / 3 / เกิน 3 เดือน (1 เดือน = 30 วัน — R20-B1)
  const monthLabels: string[] = d?.monthLabels || [];
  const withMonths = (x: any) => (x ? { ...x, ...Object.fromEntries((x.months || []).map((v: number, i: number) => [`m${i}`, v])) } : x);
  const dueCols = ["notDue", "d1_30", "d31_60", "d61_90", "d90p"];
  const monthCols = monthLabels.map((_, i) => `m${i}`);
  const cols = view === "due" ? dueCols : monthCols;
  const head: Record<string, string> = { notDue: tr("ยังไม่ถึงกำหนด"), d1_30: tr("เกิน 1–30 วัน"), d31_60: tr("31–60 วัน"), d61_90: tr("61–90 วัน"), d90p: tr("เกิน 90 วัน"), ...Object.fromEntries(monthLabels.map((l, i) => [`m${i}`, tr("อายุ {0}", l)])) };
  const rows = (d?.rows || []).map(withMonths);
  const totals = withMonths(d?.totals);
  return (
    <>
      <Space wrap style={{ marginBottom: 8 }}>
        <span>{tr("ณ วันที่")}</span>
        <DatePicker format="DD/MM/YYYY" allowClear={false} value={asOf} onChange={(v) => v && setAsOf(v)} />
        <Segmented value={view} onChange={(v) => setView(v as any)} options={[{ value: "due", label: tr("ตามวันเกินกำหนด") }, { value: "month", label: tr("ตามอายุบิล (เดือน)") }]} />
        <Button icon={<DownloadOutlined />} disabled={!d?.rows?.length} onClick={() => csv(`ap-aging-${d.asOf}.csv`, [[tr("ผู้ขาย"), ...cols.map((c) => head[c]), tr("รวมค้าง"), tr("CN ยังไม่หัก"), tr("สุทธิ"), tr("ใบ"), tr("ครบกำหนดเก่าสุด")], ...rows.map((x: any) => [name(x.supplierId), ...cols.map((c) => x[c]), x.total, x.creditLeft, x.net, x.invoices, x.oldestDue])])}>CSV</Button>
      </Space>
      <Table
        size="small"
        rowKey="supplierId"
        loading={r.loading}
        dataSource={rows}
        pagination={false}
        scroll={{ x: 1100 }}
        columns={[
          { title: tr("ผู้ขาย"), dataIndex: "supplierId", fixed: "left", width: 260, render: (v: string) => <a onClick={() => onStatement(v)}>{name(v)}</a> },
          ...(view === "due" ? [{ title: tr(head.notDue), dataIndex: "notDue", align: "right" as const, render: money }] : []),
          ...(view === "due" ? cols.slice(1) : cols).map((c, i) => ({ title: tr(head[c]), dataIndex: c, align: "right" as const, render: view === "due" || i === cols.length - 1 ? red : money, sorter: (a: any, b: any) => a[c] - b[c] })),
          { title: tr("รวมค้าง"), dataIndex: "total", align: "right", render: (v: number) => <b>{money(v)}</b>, sorter: (a: any, b: any) => a.total - b.total, defaultSortOrder: "descend" as const },
          { title: tr("CN ยังไม่หัก"), dataIndex: "creditLeft", align: "right", render: (v: number) => (v ? <span style={{ color: "#389e0d" }}>−{money(v)}</span> : "-") },
          { title: tr("สุทธิ"), dataIndex: "net", align: "right", render: money },
          { title: tr("ใบ"), dataIndex: "invoices", align: "right" },
        ]}
        summary={() =>
          totals ? (
            <Table.Summary fixed>
              <Table.Summary.Row>
                <Table.Summary.Cell index={0}><b>{tr("รวม")}</b></Table.Summary.Cell>
                {[...cols, "total", "creditLeft", "net", "invoices"].map((c, i) => (
                  <Table.Summary.Cell key={c} index={i + 1} align="right"><b>{c === "invoices" ? totals[c] : money(totals[c])}</b></Table.Summary.Cell>
                ))}
              </Table.Summary.Row>
            </Table.Summary>
          ) : null
        }
      />
    </>
  );
}

// ---------- Statement ----------
const TYPE: Record<string, { label: string; color: string }> = { invoice: { label: tr("ตั้งหนี้"), color: "blue" }, payment: { label: tr("จ่าย"), color: "green" }, credit: { label: "CN", color: "purple" } };
function Statement({ supplierId, setSupplierId }: { supplierId?: string; setSupplierId: (v?: string) => void }) {
  const api = usePif();
  const { byId } = useSuppliers();
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().subtract(89, "day"), dayjs()]);
  const params = { supplierId, from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
  const r = useLoad<any>(() => (api.ready && supplierId ? api.finance.get("/reports/statement", { params }) : null), [api, JSON.stringify(params)]);
  const d = r.data;
  const s = supplierId ? byId[supplierId] : undefined;
  return (
    <>
      <Space wrap style={{ marginBottom: 8 }} className="no-print">
        <SupplierSelect activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
        <DatePicker.RangePicker format="DD/MM/YYYY" allowClear={false} value={range} onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])} />
        <Button icon={<PrinterOutlined />} disabled={!d} onClick={() => window.print()}>{tr("พิมพ์")}</Button>
        <Button icon={<DownloadOutlined />} disabled={!d?.entries?.length} onClick={() => csv(`statement-${s?.code || supplierId}-${d.from}-${d.to}.csv`, [[tr("วันที่"), tr("รายการ"), tr("เลขที่"), tr("รายละเอียด"), tr("เพิ่มหนี้"), tr("ลดหนี้"), tr("คงเหลือ")], ["", tr("ยอดยกมา"), "", "", "", "", d.opening], ...d.entries.map((e: any) => [e.date, TYPE[e.type]?.label, e.ref, e.detail, e.debit || "", e.credit || "", e.balance])])}>CSV</Button>
      </Space>
      {!supplierId ? (
        <Empty description={tr("เลือกผู้ขาย")} />
      ) : (
        d && (
          <>
            <Descriptions size="small" bordered column={{ xs: 1, md: 4 }} style={{ marginBottom: 8 }}>
              <Descriptions.Item label={tr("ผู้ขาย")}>{s ? `${s.code} · ${s.name}` : supplierId}</Descriptions.Item>
              <Descriptions.Item label={tr("ช่วง")}>{day(d.from)} – {day(d.to)}</Descriptions.Item>
              <Descriptions.Item label={tr("ยอดยกมา")}>{money(d.opening)}</Descriptions.Item>
              <Descriptions.Item label={tr("คงเหลือ")}><b>{money(d.closing)}</b></Descriptions.Item>
            </Descriptions>
            <Table scroll={{ x: "max-content" }}
              size="small"
              rowKey={(e: any) => `${e.type}-${e.id}`}
              loading={r.loading}
              dataSource={d.entries}
              pagination={false}
              columns={[
                { title: tr("วันที่"), dataIndex: "date", render: day, width: 100 },
                { title: tr("รายการ"), dataIndex: "type", width: 90, render: (v) => <Tag color={TYPE[v]?.color}>{tr(TYPE[v]?.label || v)}</Tag> },
                { title: tr("เลขที่"), dataIndex: "ref" },
                { title: tr("รายละเอียด"), dataIndex: "detail", render: (v) => <Typography.Text type="secondary">{v}</Typography.Text> },
                { title: tr("เพิ่มหนี้"), dataIndex: "debit", align: "right", render: (v) => (v ? money(v) : "") },
                { title: tr("ลดหนี้"), dataIndex: "credit", align: "right", render: (v) => (v ? money(v) : "") },
                { title: tr("คงเหลือ"), dataIndex: "balance", align: "right", render: (v) => <b>{money(v)}</b> },
              ]}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={4} align="right"><b>{tr("รวมในช่วง")}</b></Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right"><b>{money(d.debit)}</b></Table.Summary.Cell>
                  <Table.Summary.Cell index={2} align="right"><b>{money(d.credit)}</b></Table.Summary.Cell>
                  <Table.Summary.Cell index={3} align="right"><b>{money(d.closing)}</b></Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />
            <Typography.Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>
              {tr("คงเหลือ = ตั้งหนี้ − จ่าย − CN ที่ได้รับทั้งหมด (รวม CN ที่ยังไม่ได้หักกับใบใด) จึงอาจน้อยกว่ายอดค้างรายใบที่หน้าเจ้าหนี้")}
            </Typography.Paragraph>
          </>
        )
      )}
    </>
  );
}

// ---------- แผนเงินจ่าย ----------
function CashPlan() {
  const api = usePif();
  const { byId } = useSuppliers();
  const [group, setGroup] = useState("week");
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs(), dayjs().add(55, "day")]);
  const [supplierId, setSupplierId] = useState<string>();
  const params = { group, supplierId, from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
  const r = useLoad<any>(() => (api.ready ? api.finance.get("/reports/cash-plan", { params }) : null), [api, JSON.stringify(params)]);
  const budgets = useLoad<any[]>(() => (api.ready ? api.finance.get("/budgets/usage") : null), [api]);
  const d = r.data;
  const label = (p: string) => (p === "overdue" ? tr("เกินกำหนด (ค้างจ่าย)") : group === "week" ? tr("สัปดาห์ {0}", day(p)) : group === "month" ? dayjs(p + "-01").format("MM/YYYY") : day(p));
  const name = (id: string) => byId[id]?.name || id;
  return (
    <>
      <Space wrap style={{ marginBottom: 8 }}>
        <Segmented value={group} onChange={(v) => setGroup(String(v))} options={[{ value: "day", label: tr("รายวัน") }, { value: "week", label: tr("รายสัปดาห์") }, { value: "month", label: tr("รายเดือน") }]} />
        <DatePicker.RangePicker format="DD/MM/YYYY" allowClear={false} value={range} onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])} />
        <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 280 }} />
      </Space>
      {d?.forecastError && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("ดึงยอดคาดการณ์จาก PO ไม่ได้: {0}", d.forecastError)} />}
      {d && <Typography.Paragraph>{tr("ครบกำหนด (หนี้จริง)")} <b>{money(d.totals.due)}</b> · {tr("คาดการณ์จาก PO ค้างรับ")} <b style={{ color: "#8c8c8c" }}>{money(d.totals.forecast)}</b> · {tr("รวม")} <b>{money(d.totals.due + d.totals.forecast)}</b></Typography.Paragraph>}
      <Table scroll={{ x: "max-content" }}
        size="small"
        rowKey="period"
        loading={r.loading}
        dataSource={d?.rows || []}
        pagination={false}
        expandable={{
          expandedRowRender: (x: any) => (
            <Table scroll={{ x: "max-content" }} size="small" rowKey="supplierId" pagination={false} dataSource={x.bySupplier}
              columns={[
                { title: tr("ผู้ขาย"), dataIndex: "supplierId", render: name },
                { title: tr("ครบกำหนด"), dataIndex: "due", align: "right", render: (v: number) => (v ? money(v) : "") },
                { title: tr("คาดการณ์จาก PO"), dataIndex: "forecast", align: "right", render: (v: number) => (v ? money(v) : "") },
              ]} />
          ),
        }}
        columns={[
          { title: tr("ช่วง"), dataIndex: "period", render: (v: string) => (v === "overdue" ? <b style={{ color: "#cf1322" }}>{label(v)}</b> : label(v)) },
          { title: tr("ครบกำหนด (หนี้จริง)"), dataIndex: "due", align: "right", render: money },
          { title: tr("ใบ"), dataIndex: "invoices", align: "right" },
          { title: tr("คาดการณ์จาก PO"), dataIndex: "forecast", align: "right", render: (v: number) => <span style={{ color: "#8c8c8c" }}>{money(v)}</span> },
          { title: "PO", dataIndex: "pos", align: "right" },
          { title: tr("รวม"), dataIndex: "total", align: "right", render: (v: number) => <b>{money(v)}</b> },
        ]}
      />
      {(budgets.data || []).length > 0 && (
        <>
          <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("งบเงินสดรอบปัจจุบัน")}</Typography.Title>
          <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={budgets.data || []}
            columns={[
              { title: tr("งบ"), render: (_, b: any) => (b.scope === "all" ? tr("รวมทุกบริษัท") : name(b.supplierId)) },
              { title: tr("รอบ"), render: (_, b: any) => `${day(b.from)} – ${day(b.to)}` },
              { title: tr("งบ"), dataIndex: "amount", align: "right", render: money },
              { title: tr("ใช้ (ครบกำหนด)"), dataIndex: "used", align: "right", render: money },
              { title: tr("เหลือ"), dataIndex: "left", align: "right", render: (v: number, b: any) => <span style={{ color: b.over ? "#cf1322" : undefined }}>{money(v)}</span> },
            ]} />
        </>
      )}
    </>
  );
}

// ---------- PO ที่จะเป็นหนี้ ----------
function Forecast() {
  const api = usePif();
  const { byId } = useSuppliers();
  const [supplierId, setSupplierId] = useState<string>();
  const r = useLoad<any>(() => (api.ready ? api.finance.get("/reports/po-forecast", { params: { supplierId } }) : null), [api, supplierId]);
  const d = r.data;
  return (
    <>
      <Space wrap style={{ marginBottom: 8 }}>
        <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
        {d && <span>{tr("{0} ใบ · รวม {1}", d.rows.length, money(d.total))}</span>}
      </Space>
      {d?.error && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={d.error} />}
      <Table scroll={{ x: "max-content" }}
        size="small"
        rowKey="poId"
        loading={r.loading}
        dataSource={d?.rows || []}
        pagination={{ pageSize: 50 }}
        columns={[
          { title: "PO", dataIndex: "poNo", render: (v: string, x: any) => <Link href={`/page/purchasing/pos/${x.poId}`}>{v}</Link> },
          { title: tr("ผู้ขาย"), dataIndex: "supplierId", render: (v: string) => byId[v]?.name || v },
          { title: tr("สถานะ"), dataIndex: "status", render: (v: string) => <Tag>{v}</Tag> },
          { title: tr("คาดว่ารับของ"), dataIndex: "eta", render: (v: string, x: any) => <>{day(v)} {x.etaSource === "estimate" && <Tag>{tr("ประมาณ")}</Tag>}</> },
          { title: tr("คาดว่าครบกำหนดจ่าย"), dataIndex: "dueDate", render: day },
          { title: tr("ค้างรับ (ก่อน VAT)"), dataIndex: "openSubtotal", align: "right", render: money },
          { title: tr("ยอดหนี้ที่คาด"), dataIndex: "amount", align: "right", render: (v: number) => <b>{money(v)}</b> },
        ]}
      />
      <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
        {tr("นับ PO ที่อนุมัติแล้วยังไม่ปิด: จำนวนค้างรับ × ราคาหลังดีล − ส่วนลดเงินสด + VAT · วันรับ = วันที่ผู้แทนแจ้ง (ถ้ามี) ไม่งั้นประมาณ 7 วันหลังส่ง PO · ครบกำหนด = วันรับ + เครดิตของบริษัท")}
      </Typography.Paragraph>
    </>
  );
}
