"use client";
// Card Data (SRC-0074) — ชิ้นส่วนที่ใช้ร่วมทุกการ์ด: ตัวกรองช่วงวัน/ช่องทาง, ตารางรายการขาย, ตารางจัดกลุ่ม
// ข้อมูลจาก master-data /cards/* (รวมบิล ecommerce ใน core + บิลหน้าร้าน POS)
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Segmented, Space, Table, Tag, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { fmtMoney, fmtQty } from "@/app/lib/pif/master";

export interface CardFilter { from: string; to: string; channel?: "ECOM" | "POS" }
export const CHANNEL: Record<string, { label: string; color: string }> = {
  ECOM: { label: tr("ออนไลน์/สายส่ง"), color: "blue" },
  POS: { label: tr("หน้าร้าน"), color: "green" },
};
export const cardHref = (type: string, id: string) => `/page/cards?type=${type}&id=${encodeURIComponent(id)}`;

export function defaultFilter(days = 90): CardFilter {
  return { from: dayjs().subtract(days - 1, "day").format("YYYY-MM-DD"), to: dayjs().format("YYYY-MM-DD") };
}

export function FilterBar({ value, onChange, extra }: { value: CardFilter; onChange: (f: CardFilter) => void; extra?: React.ReactNode }) {
  const quick = [
    { label: tr("7 วัน"), d: 7 },
    { label: tr("30 วัน"), d: 30 },
    { label: tr("90 วัน"), d: 90 },
    { label: tr("1 ปี"), d: 365 },
  ];
  return (
    <Space wrap style={{ marginBottom: 12 }}>
      <DatePicker.RangePicker
        allowClear={false}
        value={[dayjs(value.from), dayjs(value.to)]}
        onChange={(v) => v && v[0] && v[1] && onChange({ ...value, from: (v[0] as Dayjs).format("YYYY-MM-DD"), to: (v[1] as Dayjs).format("YYYY-MM-DD") })}
      />
      {quick.map((q) => (
        <Button key={q.d} size="small" onClick={() => onChange({ ...value, ...defaultFilter(q.d) })}>
          {q.label}
        </Button>
      ))}
      <Segmented
        value={value.channel || "ALL"}
        onChange={(v) => onChange({ ...value, channel: v === "ALL" ? undefined : (v as any) })}
        options={[
          { value: "ALL", label: tr("ทุกช่องทาง") },
          { value: "ECOM", label: tr(CHANNEL.ECOM.label) },
          { value: "POS", label: tr(CHANNEL.POS.label) },
        ]}
      />
      {extra}
    </Space>
  );
}

export function downloadCsv(name: string, rows: any[][]) {
  const csv = "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
}

const Warn = ({ w }: { w?: string[] }) => (w && w.length ? <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={w.join(" · ")} /> : null);

// ---------- รายการขายทีละบรรทัด ----------
export function SalesLines({ filter, scope, hide = [] }: { filter: CardFilter; scope: Record<string, string | undefined>; hide?: ("customer" | "product" | "seller")[] }) {
  const api = usePif();
  const [page, setPage] = useState(1);
  const params = { ...scope, ...filter, page, pageSize: 50 };
  const res = useLoad<any>(() => (api.ready ? api.master.get("/cards/sales", { params }) : null), [api, JSON.stringify(params)]);
  const d = res.data;
  const cols: any[] = [
    { title: tr("วันที่เวลา"), dataIndex: "at", width: 140, render: (v: string) => dayjs(v).format("DD/MM/YY HH:mm") },
    { title: tr("ช่องทาง"), dataIndex: "channel", width: 100, render: (v: string, r: any) => <Tag color={CHANNEL[v]?.color}>{tr(CHANNEL[v]?.label || v)}{r.terminal ? ` ${r.terminal}` : ""}</Tag> },
    { title: tr("เลขบิล"), dataIndex: "docNo", width: 150 },
    !hide.includes("customer") && { title: tr("ลูกค้า"), dataIndex: "customerName", render: (v: string, r: any) => (r.customerId ? <Link href={cardHref("customer", r.customerId)}>{r.customerCode} · {v}</Link> : <span>{v}</span>) },
    !hide.includes("product") && { title: tr("สินค้า"), dataIndex: "productName", render: (v: string, r: any) => (r.productId ? <Link href={cardHref("product", r.productId)}>{v}</Link> : v) },
    { title: tr("จำนวน"), dataIndex: "qty", align: "right", width: 110, render: (v: number, r: any) => `${fmtQty(v)} ${r.unitName || ""}` },
    { title: tr("ราคา/หน่วย"), dataIndex: "unitPrice", align: "right", width: 100, render: fmtMoney },
    { title: tr("ส่วนลด"), dataIndex: "discount", align: "right", width: 80, render: (v: number) => (v ? fmtMoney(v) : "") },
    { title: tr("ยอด"), dataIndex: "amount", align: "right", width: 100, render: fmtMoney },
    !hide.includes("seller") && { title: tr("ผู้ขาย"), dataIndex: "seller", width: 110, render: (v: string) => (v ? <Link href={cardHref("staff", v)}>{v}</Link> : <Typography.Text type="secondary">{tr("ไม่ระบุ")}</Typography.Text>) },
  ].filter(Boolean);
  return (
    <>
      <Warn w={d?.warnings} />
      <Space style={{ marginBottom: 8 }} wrap>
        <span>{tr("รวม {0} รายการ · {1} บาท", (d?.total || 0).toLocaleString(), fmtMoney(d?.amount))}</span>
        {d?.bySource?.ECOM && <Tag color="blue">{tr("ออนไลน์/สายส่ง")} {fmtMoney(d.bySource.ECOM.amount)}</Tag>}
        {d?.bySource?.POS && <Tag color="green">{tr("หน้าร้าน")} {fmtMoney(d.bySource.POS.amount)}</Tag>}
        <Button
          size="small"
          icon={<DownloadOutlined />}
          disabled={!d?.rows?.length}
          onClick={() => downloadCsv("sales-lines.csv", [[tr("วันที่"), tr("ช่องทาง"), tr("เลขบิล"), tr("รหัสลูกค้า"), tr("ลูกค้า"), tr("รหัสสินค้า"), tr("สินค้า"), tr("จำนวน"), tr("หน่วย"), tr("ราคา/หน่วย"), tr("ส่วนลด"), tr("ยอด"), tr("ผู้ขาย")], ...d.rows.map((r: any) => [dayjs(r.at).format("YYYY-MM-DD HH:mm"), r.channel, r.docNo, r.customerCode, r.customerName, r.productCode, r.productName, r.qty, r.unitName, r.unitPrice, r.discount, r.amount, r.seller || ""])])}
        >
          {tr("CSV (หน้านี้)")}
        </Button>
      </Space>
      <Table
        size="small"
        rowKey={(r: any, i) => `${r.channel}-${r.docNo}-${i}`}
        loading={res.loading}
        dataSource={d?.rows || []}
        columns={cols}
        scroll={{ x: 1100 }}
        pagination={{ current: page, pageSize: 50, total: Math.min(d?.total || 0, 5000), showSizeChanger: false, onChange: setPage }}
      />
    </>
  );
}

// ---------- จัดกลุ่ม (1–2 มิติ) ----------
const DIM_LINK: Record<string, string> = { customer: "customer", product: "product", seller: "staff", supplier: "supplier" };
export function dimCell(dim: string, v: any) {
  if (!v) return "-";
  const t = DIM_LINK[dim];
  const text = v.code && v.code !== v.label ? `${v.code} · ${v.label}` : v.label;
  if (t && v.key && !["none", "walk-in"].includes(v.key) && !String(v.key).includes(":")) return <Link href={cardHref(t, v.key)}>{text}</Link>;
  if (dim === "channel") return <Tag color={CHANNEL[v.key]?.color}>{tr(CHANNEL[v.key]?.label || v.label)}</Tag>;
  return text;
}

export function SalesGroup({ filter, scope, by, title }: { filter: CardFilter; scope: Record<string, string | undefined>; by: string; title?: string }) {
  const api = usePif();
  const params = { ...scope, ...filter, by };
  const res = useLoad<any>(() => (api.ready ? api.master.get("/cards/sales/group", { params }) : null), [api, JSON.stringify(params)]);
  const d = res.data;
  const dims: string[] = by.split(",");
  const dimLabel = (k: string) => d?.dims?.find((x: any) => x.key === k)?.label || k;
  const cols: any[] = [
    ...dims.map((k) => ({ title: tr(dimLabel(k)), key: k, render: (_: any, r: any) => dimCell(k, r[k]), sorter: (a: any, b: any) => String(a[k]?.label).localeCompare(String(b[k]?.label)) })),
    { title: tr("บิล"), dataIndex: "bills", align: "right", width: 80, sorter: (a: any, b: any) => a.bills - b.bills },
    { title: tr("จำนวน (หน่วยย่อย)"), dataIndex: "qtyBase", align: "right", width: 130, render: fmtQty, sorter: (a: any, b: any) => a.qtyBase - b.qtyBase },
    { title: tr("ยอดขาย"), dataIndex: "amount", align: "right", width: 120, render: fmtMoney, sorter: (a: any, b: any) => a.amount - b.amount, defaultSortOrder: "descend" },
    { title: tr("ออนไลน์/สายส่ง"), dataIndex: "ECOM", align: "right", width: 120, render: fmtMoney },
    { title: tr("หน้าร้าน"), dataIndex: "POS", align: "right", width: 100, render: fmtMoney },
    { title: tr("ล่าสุด"), dataIndex: "lastAt", width: 120, render: (v: string) => (v ? dayjs(v).format("DD/MM/YY HH:mm") : "-"), sorter: (a: any, b: any) => dayjs(a.lastAt).valueOf() - dayjs(b.lastAt).valueOf() },
  ];
  return (
    <>
      <Warn w={d?.warnings} />
      <Space style={{ marginBottom: 8 }} wrap>
        {title && <Typography.Text strong>{title}</Typography.Text>}
        <span>{tr("{0} กลุ่ม · รวม {1} บาท", (d?.rows?.length || 0).toLocaleString(), fmtMoney(d?.totals?.amount))}</span>
        <Button
          size="small"
          icon={<DownloadOutlined />}
          disabled={!d?.rows?.length}
          onClick={() => downloadCsv(`sales-by-${by}.csv`, [[...dims.flatMap((k) => [tr("รหัส{0}", dimLabel(k)), dimLabel(k)]), tr("บิล"), tr("จำนวนหน่วยย่อย"), tr("ยอดขาย"), tr("ออนไลน์/สายส่ง"), tr("หน้าร้าน"), tr("ล่าสุด")], ...d.rows.map((r: any) => [...dims.flatMap((k) => [r[k]?.code, r[k]?.label]), r.bills, r.qtyBase, r.amount, r.ECOM, r.POS, r.lastAt ? dayjs(r.lastAt).format("YYYY-MM-DD HH:mm") : ""])])}
        >
          CSV
        </Button>
      </Space>
      <Table size="small" rowKey={(r: any) => dims.map((k) => r[k]?.key).join("|")} loading={res.loading} dataSource={d?.rows || []} columns={cols} scroll={{ x: 900 }} pagination={{ pageSize: 50, showSizeChanger: false }} />
    </>
  );
}
