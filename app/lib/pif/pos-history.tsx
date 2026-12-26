"use client";
// ประวัติซื้อของลูกค้าที่หน้าขาย (SRC-0121): บิลล่าสุด + สินค้าที่เคยซื้อ — POST /sales/customer-history
// ตอนนี้มีเฉพาะบิลในระบบใหม่ (ประวัติ MemberSoft เข้าเมื่อได้ข้อมูล)
import { tr } from "@/app/lib/pif/i18n";
import { Button, Drawer, Empty, Input, Table, Tabs, Tag, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import React, { useEffect, useMemo, useState } from "react";

const baht = (v: any) => (v == null ? "-" : Number(v).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const qtyText = (v: any) => (v == null ? "-" : Number(v).toLocaleString("th-TH", { maximumFractionDigits: 3 }));
const day = (v: any) => (v ? dayjs(v).format("DD/MM/YY HH:mm") : "-");

type Props = {
  api: any;
  open: boolean;
  customer: { id: string; code: string; name: string } | null;
  onClose: () => void;
  onAdd: (p: { productId: string; productCode: string; name: string }) => void;
  legacyCode?: string | null; // รหัส MemberSoft
};

export default function CustomerHistory({ api, open, customer, onClose, onAdd, legacyCode }: Props) {
  const [data, setData] = useState<{ bills: any[]; products: any[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (!open || !customer?.id || !api?.ready) return;
    let stop = false;
    setLoading(true);
    setQ("");
    api.sales
      .post("/sales/customer-history", { customerId: customer.id })
      .then((r: any) => !stop && setData(r.data || { bills: [], products: [] }))
      .catch(() => !stop && setData({ bills: [], products: [] }))
      .finally(() => !stop && setLoading(false));
    return () => {
      stop = true;
    };
  }, [open, customer?.id, api]);

  const products = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = data?.products || [];
    return t ? list.filter((p) => `${p.productCode} ${p.name}`.toLowerCase().includes(t)) : list;
  }, [data, q]);

  return (
    <Drawer open={open} onClose={onClose} width={760} title={customer ? `${tr("ประวัติซื้อ")} · ${customer.code}${legacyCode && legacyCode !== customer.code ? ` (${legacyCode})` : ""} ${customer.name}` : tr("ประวัติซื้อ")} destroyOnClose>
      <Tabs
        items={[
          {
            key: "products",
            label: `${tr("สินค้าที่เคยซื้อ")} (${data?.products.length ?? 0})`,
            children: (
              <>
                <Input allowClear autoFocus placeholder={tr("ค้นรหัส/ชื่อสินค้า")} value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 8 }} />
                <Table
                  size="small"
                  rowKey="productId"
                  loading={loading}
                  dataSource={products}
                  pagination={{ pageSize: 50, hideOnSinglePage: true, size: "small" }}
                  locale={{ emptyText: <Empty description={tr("ยังไม่มีประวัติซื้อในระบบใหม่")} /> }}
                  columns={[
                    { title: tr("สินค้า"), render: (_: any, p: any) => <div><b>{p.name}</b> <Typography.Text type="secondary" style={{ fontSize: 12 }}>{p.productCode}</Typography.Text></div> },
                    { title: tr("ซื้อล่าสุด"), width: 120, render: (_: any, p: any) => <div style={{ fontSize: 12 }}>{day(p.lastAt)}<div style={{ color: "#999" }}>{p.lastDocNo}</div></div> },
                    { title: tr("ครั้งล่าสุด"), width: 130, align: "right" as const, render: (_: any, p: any) => <div>{qtyText(p.lastQty)} {p.unitName}<div style={{ fontSize: 12, color: "#1677ff" }}>฿{baht(p.lastPrice)} / {p.unitName}</div></div> },
                    { title: tr("ซื้อ (บิล)"), dataIndex: "times", width: 80, align: "right" as const },
                    { width: 70, render: (_: any, p: any) => <Button size="small" icon={<PlusOutlined />} onClick={() => onAdd(p)}>{tr("เพิ่ม")}</Button> },
                  ]}
                />
              </>
            ),
          },
          {
            key: "bills",
            label: `${tr("บิลล่าสุด")} (${data?.bills.length ?? 0})`,
            children: (
              <Table
                size="small"
                rowKey="id"
                loading={loading}
                dataSource={data?.bills || []}
                pagination={false}
                locale={{ emptyText: <Empty description={tr("ยังไม่มีบิลในระบบใหม่")} /> }}
                expandable={{
                  expandedRowRender: (b: any) => (
                    <Table
                      size="small"
                      rowKey={(l: any, i?: number) => `${b.id}-${i}`}
                      pagination={false}
                      dataSource={b.lines}
                      columns={[
                        { title: tr("สินค้า"), render: (_: any, l: any) => <span>{l.name} <Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.productCode}</Typography.Text>{l.free && <Tag color="magenta" style={{ marginLeft: 6 }}>{tr("แถม")}</Tag>}</span> },
                        { title: tr("จำนวน"), width: 110, align: "right" as const, render: (_: any, l: any) => `${qtyText(l.qty)} ${l.unitName}` },
                        { title: tr("ราคา/หน่วย"), width: 100, align: "right" as const, render: (_: any, l: any) => baht(l.price) },
                        { title: tr("รวม"), width: 100, align: "right" as const, render: (_: any, l: any) => baht(l.lineTotal) },
                        { width: 60, render: (_: any, l: any) => !l.free && <Button size="small" type="text" icon={<PlusOutlined />} onClick={() => onAdd(l)} /> },
                      ]}
                    />
                  ),
                }}
                columns={[
                  { title: tr("เลขที่"), dataIndex: "docNo", width: 150 },
                  { title: tr("วันที่"), width: 120, render: (_: any, b: any) => day(b.paidAt) },
                  { title: tr("ชนิด"), width: 110, render: (_: any, b: any) => <>{b.docKind === "delivery" ? <Tag color="blue">{tr("ใบส่งสินค้า")}</Tag> : <Tag>{tr("ใบเสร็จ")}</Tag>}{b.status === "voided" && <Tag color="red">{tr("ยกเลิก")}</Tag>}</> },
                  { title: tr("รายการ"), width: 70, align: "right" as const, render: (_: any, b: any) => b.lines.length },
                  { title: tr("ยอด"), width: 110, align: "right" as const, render: (_: any, b: any) => <b style={b.status === "voided" ? { textDecoration: "line-through", color: "#999" } : undefined}>{baht(b.total)}</b> },
                  { title: tr("ผู้ขาย"), dataIndex: "seller", width: 100, ellipsis: true },
                ]}
              />
            ),
          },
        ]}
      />
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("แสดงบิลในระบบใหม่ — ประวัติจาก MemberSoft จะเพิ่มเมื่อนำเข้าข้อมูลแล้ว")}</Typography.Text>
    </Drawer>
  );
}
