"use client";
// หน้าสร้าง PO จากจุดสั่งซื้อ: แสดงทุกรายการที่เตรียมสั่ง แยกตามใบ PO ที่จะได้ · แก้จำนวน/ราคา · เพิ่มสินค้าอื่นได้
import { tr } from "@/app/lib/pif/i18n";
import { CloseOutlined } from "@ant-design/icons";
import { Card, Button, Drawer, Empty, InputNumber, Space, Table, Typography } from "antd";
import { useState } from "react";
import { money, qty } from "@/app/lib/pif/labels";
import { ProductPicker } from "@/app/lib/pif/pickers";
import { lastBoughtAt, levelOf, monthsOfSupply, QtyMode, suggestOf } from "@/app/lib/pif/reorder";
import { day } from "@/app/lib/pif/labels";

export interface CartItem {
  row: any;
  units: number; // หน่วยซื้อ
  price: number; // ต่อหน่วยซื้อ
  reason: string;
  auto: boolean; // จำนวนมาจากสูตร (ยังไม่แก้เอง) → เปลี่ยนตามเมื่อสลับสูตร
  supplier?: { id: string; name: string }; // เลือกผู้ขายอื่นแทนผู้ขายหลัก
}

export function CreateDrawer({ open, groups, mode, config, nameOf, onUnits, onPrice, onAdd, reasonInput, footer, onClose }: {
  open: boolean;
  groups: { key: string; label: string; items: CartItem[] }[];
  mode: QtyMode;
  config: any;
  nameOf: (r: any) => string;
  onUnits: (r: any, units: number | null) => void;
  onPrice: (proId: string, price: number) => void;
  onAdd: (proId: string) => Promise<void>;
  reasonInput: (c: CartItem) => React.ReactNode;
  footer: React.ReactNode;
  onClose: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const count = groups.reduce((t, g) => t + g.items.length, 0);
  const small = { fontSize: 12, color: "#8c8c8c" } as const;
  return (
    <Drawer open={open} width="100%" onClose={onClose} title={tr("สร้าง PO · {0} รายการ → {1} ใบ", count, groups.length)} footer={footer}>
      <Space wrap style={{ marginBottom: 12 }}>
        <b>{tr("เพิ่มสินค้า:")}</b>
        <ProductPicker key={count} style={{ width: 420 }} onChange={async (id) => { if (!id || adding) return; setAdding(true); await onAdd(id); setAdding(false); }} />
      </Space>
      {!count && <Empty description={tr("ยังไม่มีรายการ — เพิ่มสินค้าด้านบน")} />}
      {groups.map((g, i) => (
        <Card key={g.key} size="small" style={{ marginBottom: 12 }} title={tr("ใบที่ {0}: {1} ({2} รายการ)", i + 1, g.label, g.items.length)} extra={<b>{money(g.items.reduce((t, c) => t + c.units * (c.price || 0), 0))}</b>}>
          <Table
            rowKey={(c: CartItem) => c.row.proId}
            size="small"
            dataSource={g.items}
            pagination={{ pageSize: 50, hideOnSinglePage: true }}
            scroll={{ x: 1000 }}
            columns={[
              { title: tr("สินค้า"), render: (_, c) => <>{nameOf(c.row)}<div style={small}>{c.row.proId}</div></> },
              { title: tr("สต๊อก / ค้างรับ"), align: "right", width: 120, render: (_, c) => <><b style={{ color: levelOf(c.row, config).color }}>{qty(c.row.sellable)}</b>{c.row.onOrder > 0 && <div style={{ fontSize: 12, color: "#1677ff" }}>{tr("ค้างรับ {0}", qty(c.row.onOrder))}</div>}</> },
              { title: tr("เหลือขายอีก"), align: "right", width: 100, render: (_, c) => (c.row.daysLeft === null ? "-" : tr("{0} วัน", qty(c.row.daysLeft))) },
              { title: tr("ซื้อล่าสุด"), align: "right", width: 120, render: (_, c) => <>{c.row.lastBuy ? `${qty(c.row.lastBuy.qty)} ${c.row.lastBuy.unitName}` : "-"}{lastBoughtAt(c.row) && <div style={small}>{day(lastBoughtAt(c.row))}</div>}</> },
              { title: tr("แนะนำ"), align: "right", width: 80, render: (_, c) => qty(suggestOf(c.row, mode)) || "-" },
              {
                title: tr("จำนวนสั่ง"), width: 230, render: (_, c) => {
                  const m = monthsOfSupply(c.row, c.units);
                  return <><InputNumber size="small" min={0} value={c.units} addonAfter={c.row.purchaseUnit?.name || "?"} onChange={(v) => v && onUnits(c.row, v)} /><div style={small}>{m === null ? tr("ไม่มียอดขาย 6 เดือน") : tr("ใช้ได้ {0} เดือน", m)}</div>{reasonInput(c)}</>;
                },
              },
              { title: tr("ราคา/หน่วย"), width: 130, render: (_, c) => <InputNumber size="small" min={0} status={c.price ? undefined : "warning"} value={c.price} onChange={(v) => onPrice(c.row.proId, v ?? 0)} style={{ width: "100%" }} /> },
              { title: tr("รวม"), align: "right", width: 110, render: (_, c) => money(c.units * (c.price || 0)) },
              { title: "", width: 40, render: (_, c) => <Button size="small" type="text" danger icon={<CloseOutlined />} aria-label={tr("เอารายการออก")} onClick={() => onUnits(c.row, null)} /> },
            ]}
          />
        </Card>
      ))}
      {count > 0 && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("จำนวนแนะนำไม่หักของค้างรับ — ถ้ามีค้างรับอยู่แล้วตรวจก่อนสั่งซ้ำ")}</Typography.Text>}
    </Drawer>
  );
}
