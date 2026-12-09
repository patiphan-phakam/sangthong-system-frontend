"use client";
// ประวัติการทำงานของ master-data (ใคร ทำอะไร เมื่อไร) — ใช้ทั้งหน้ารวม /page/master/audit และแท็บ "ประวัติ" ในหน้าสินค้า/ลูกค้า/ผู้ขาย
// ข้อมูลแก้/ลบไม่ได้ (trigger ใน DB) · รายละเอียดเต็มดูได้จากปุ่ม "ดู"
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Button, Popover, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";

export const AUDIT_ENTITY: Record<string, [string, string]> = {
  PRODUCT: [tr("สินค้า"), "blue"], UNIT: [tr("หน่วย"), "geekblue"], BARCODE: [tr("บาร์โค้ด"), "purple"], PRICE: [tr("ราคา"), "gold"], PRICE_ALERT: [tr("แจ้งเตือนราคา"), "orange"],
  CUSTOMER_PRICE: [tr("ราคาพิเศษ"), "volcano"], CATEGORY: [tr("หมวด"), "cyan"], REF: [tr("ข้อมูลอ้างอิง"), "default"], CUSTOMER: [tr("ลูกค้า"), "green"], SUPPLIER: [tr("ผู้ขาย"), "lime"],
  ADDRESS: [tr("ที่อยู่/พิกัด"), "green"], CONTACT: [tr("ผู้ติดต่อ"), "green"], SUPPLIER_BANK: [tr("บัญชีธนาคาร"), "red"], SUPPLIER_PRODUCT: [tr("สินค้าของผู้ขาย"), "lime"], PERMISSION: [tr("สิทธิ์"), "magenta"],
};

const SCOPE_PATH: Record<string, string> = { PRODUCT: "products", CUSTOMER: "customers", SUPPLIER: "suppliers" };

// สรุปสั้น ๆ จาก detail ที่พบบ่อย — ที่เหลือดูจาก JSON เต็ม
function summary(r: any): string {
  const d = r.detail;
  if (!d || typeof d !== "object") return "";
  const p: string[] = [];
  if (d.reason) p.push(tr("เหตุผล: {0}", d.reason));
  if (d.after && typeof d.after === "object" && d.after.lat !== undefined) p.push(d.after.lat === null ? tr("ลบพิกัด") : `${d.after.lat}, ${d.after.lng}${d.after.pinNote ? ` · ${d.after.pinNote}` : ""}`);
  if (d.netWeightG !== undefined || d.grossWeightG !== undefined) p.push(tr("น้ำหนัก สุทธิ {0} / รวม {1} ก.", d.netWeightG ?? "-", d.grossWeightG ?? "-"));
  if (d.label) p.push(tr("ชื่อเรียก: {0}", d.label));
  if (Array.isArray(d)) p.push(d.map((x: any) => (x && typeof x === "object" && x.price !== undefined ? `${x.level || ""} ${x.unit || ""} ${x.price}` : "")).filter(Boolean).join(", "));
  if (d.price !== undefined && !Array.isArray(d)) p.push(tr("ราคา {0}", d.price));
  if (d.affected !== undefined) p.push(tr("{0} รายการ", d.affected));
  if (d.accountNo) p.push(d.accountNo);
  return p.filter(Boolean).join(" · ");
}

export function AuditTable({ rows, loading, showScope, pagination }: { rows: any[]; loading?: boolean; showScope?: boolean; pagination?: any }) {
  return (
    <Table
      rowKey="id"
      size="small"
      loading={loading}
      dataSource={rows}
      pagination={pagination ?? { pageSize: 50, showSizeChanger: false }}
      scroll={{ x: 900 }}
      columns={[
        { title: tr("เวลา"), dataIndex: "at", width: 140, render: dateTime },
        { title: tr("ผู้ทำ"), dataIndex: "actor", width: 110 },
        { title: tr("เรื่อง"), width: 150, render: (_, r: any) => <Tag color={AUDIT_ENTITY[r.entity]?.[1]}>{AUDIT_ENTITY[r.entity]?.[0] || r.entity}</Tag> },
        ...(showScope ? [{ title: tr("ของ"), width: 220, render: (_: any, r: any) => (r.scopeName && SCOPE_PATH[r.scope] ? <Link href={`/page/master/${SCOPE_PATH[r.scope]}/${r.scopeRef}`} style={{ fontSize: 12 }}>{r.scopeName}</Link> : r.scope !== r.entity ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>{AUDIT_ENTITY[r.scope]?.[0] || r.scope}</Typography.Text> : null) }] : []),
        { title: tr("การกระทำ"), dataIndex: "action", width: 240, render: (v: string) => trMsg(v) },
        { title: tr("รายละเอียด"), render: (_, r: any) => <Typography.Text type="secondary" style={{ fontSize: 12 }}>{summary(r)}</Typography.Text> },
        {
          title: "", width: 60,
          render: (_, r: any) => r.detail != null && (
            <Popover trigger="click" content={<pre style={{ maxWidth: 560, maxHeight: 400, overflow: "auto", fontSize: 11, margin: 0 }}>{JSON.stringify(r.detail, null, 2)}</pre>}>
              <Button size="small" type="link">{tr("ดู")}</Button>
            </Popover>
          ),
        },
      ]}
    />
  );
}

// แท็บ "ประวัติ" — ทุกอย่างที่เกี่ยวกับสินค้า/ลูกค้า/ผู้ขายรายนี้ (รวมหน่วย บาร์โค้ด ราคา ที่อยู่ ฯลฯ)
export function AuditHistory({ scope, scopeRef, reloadKey }: { scope: "PRODUCT" | "CUSTOMER" | "SUPPLIER"; scopeRef: string; reloadKey?: any }) {
  const api = usePif();
  const [page, setPage] = useState(1);
  const { data, loading } = useLoad<{ total: number; rows: any[] }>(
    () => (api.ready ? api.master.get("/audit", { params: { scope, scopeRef, take: 50, skip: (page - 1) * 50 } }) : null),
    [api, scope, scopeRef, page, reloadKey]
  );
  return <AuditTable rows={data?.rows || []} loading={loading} pagination={{ current: page, pageSize: 50, total: data?.total || 0, onChange: setPage, showSizeChanger: false }} />;
}
