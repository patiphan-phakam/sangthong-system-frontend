"use client";
// รายละเอียดสินค้าในหน้าจุดสั่งซื้อ: ตัวเลขสต๊อก/ขาย · ซื้อครั้งล่าสุด · ลองใส่จำนวนสั่ง · กราฟรายเดือน · ผู้ขายทุกราย · ประวัติราคาซื้อ
import { tr } from "@/app/lib/pif/i18n";
import { SettingOutlined } from "@ant-design/icons";
import { Button, Card, Col, Drawer, InputNumber, Row, Segmented, Space, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { day, money, qty } from "@/app/lib/pif/labels";
import { monthLabel } from "@/app/lib/pif/month-bars";
import { lastBoughtAt, lastPriceOf, levelOf, monthsOfSupply, QTY_MODES, QtyMode, suggestOf, trendOf } from "@/app/lib/pif/reorder";

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <Col xs={12} md={6}>
      <div style={{ border: "1px solid #f0f0f0", borderRadius: 8, padding: "8px 12px", height: "100%" }}>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{label}</Typography.Text>
        <div style={{ fontSize: 18, fontWeight: 600 }}>{value}</div>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{sub}</Typography.Text>
      </div>
    </Col>
  );
}

// กราฟแท่งพร้อมตัวเลขบนทุกแท่ง
function SalesChart({ months, unitNum }: { months: { month: string; qtyBase: number }[]; unitNum: number }) {
  const max = Math.max(1, ...months.map((m) => m.qtyBase));
  return (
    <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 190 }}>
      {months.map((m) => (
        <div key={m.month} style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 600 }}>{qty(Math.round((m.qtyBase / unitNum) * 10) / 10)}</div>
          <div style={{ height: Math.max(2, (m.qtyBase / max) * 140), background: "#00a191", opacity: 0.8, borderRadius: "4px 4px 0 0", maxWidth: 48, margin: "2px auto 0" }} />
          <div style={{ fontSize: 11, color: "#8c8c8c", whiteSpace: "nowrap", paddingTop: 4 }}>{monthLabel(m.month)}</div>
        </div>
      ))}
    </div>
  );
}

export function ProductDrawer({ row: r, name, mode, config, qtyValue, canOrder, canSetting, onQty, onSetting, onClose }: {
  row: any;
  name: string;
  mode: QtyMode;
  config: any;
  qtyValue?: number;
  canOrder: boolean;
  canSetting: boolean;
  onQty: (units: number | null, supplier?: { id: string; name: string; perBase: number | null }) => void;
  onSetting: () => void;
  onClose: () => void;
}) {
  const api = usePif();
  const [span, setSpan] = useState<6 | 12>(6);
  const hist = useLoad<any>(() => (api.ready && r ? api.purchasing.get(`/reorder/${encodeURIComponent(r.proId)}/history`) : null), [api, r?.proId]);
  if (!r) return null;
  const unit = r.purchaseUnit?.name || tr("หน่วยย่อย");
  const unitNum = r.purchaseUnit?.num || 1;
  const trend = trendOf(r);
  const months = span === 6 ? r.months12.slice(-6) : r.months12;
  const cover = monthsOfSupply(r, qtyValue || 0);
  return (
    <Drawer
      open
      width={820}
      onClose={onClose}
      title={<><div>{name}</div><Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>{[r.proId, r.barcode && tr("บาร์โค้ด {0}", r.barcode), r.group && tr("หมวด {0}", r.group), r.department].filter(Boolean).join(" · ")}</Typography.Text></>}
      extra={canSetting && <Button icon={<SettingOutlined />} onClick={onSetting}>{tr("ตั้งค่าการซื้อ")}</Button>}
    >
      <Space direction="vertical" size={16} style={{ width: "100%" }}>
        <Row gutter={[8, 8]}>
          <Stat label={tr("ขายเฉลี่ย/เดือน")} value={qty(r.avgMonthly)} sub={tr("{0}/วัน · หน่วยย่อย", qty(r.avgDaily))} />
          <Stat label={tr("ขายได้ / ค้างรับ")} value={<>{qty(r.sellable)} <span style={{ color: "#1677ff" }}>+{qty(r.onOrder)}</span></>} sub={r.daysLeft === null ? "-" : tr("เหลือขายอีก {0} วัน", r.daysLeft)} />
          <Stat label={tr("จุดสั่งซื้อ (ROP)")} value={qty(r.rop)} sub={tr("ขาย/เดือน × {0} · ให้พอขาย {1} เดือน", r.ropFactor, r.coverMonths)} />
          <Stat label={tr("สถานะ / แนวโน้ม")} value={<span style={{ color: levelOf(r, config).color, fontSize: 15 }}>{levelOf(r, config).label}</span>} sub={trend ? <span title={trend.tip} style={{ color: trend.color }}>{trend.text}</span> : "-"} />
        </Row>

        <Card size="small" title={tr("ซื้อเข้าล่าสุด")}>
          <Row justify="space-between">
            <Col>
              <div><b>{r.lastBuy ? `${qty(r.lastBuy.qty)} ${r.lastBuy.unitName}` : tr("ไม่มีข้อมูลจำนวน")}</b>{r.lastBuy?.deal && <Tag color="green" style={{ marginLeft: 8 }}>{tr("ดีล {0}", r.lastBuy.deal)}</Tag>}</div>
              <Typography.Text type="secondary">{lastBoughtAt(r) ? day(lastBoughtAt(r)) : tr("ยังไม่เคยซื้อ")}{r.lastBuy && <> · <Link href={`/page/purchasing/pos/${r.lastBuy.poId}`}>{r.lastBuy.poNo}</Link></>}</Typography.Text>
            </Col>
            <Col style={{ textAlign: "right" }}>{r.lastPrice ? <b>{money(r.lastPrice.price)} / {r.lastPrice.unitName}</b> : "-"}</Col>
          </Row>
          {canOrder && (
            <Space wrap style={{ marginTop: 12 }}>
              {QTY_MODES.map((m) => {
                const s = suggestOf(r, m.value);
                return <Button key={m.value} size="small" title={m.tip} type={m.value === mode ? "primary" : "default"} ghost={m.value === mode} disabled={!s} onClick={() => onQty(s)}>{m.label} ({qty(s)})</Button>;
              })}
              <InputNumber min={0} value={qtyValue ?? null} placeholder={String(suggestOf(r, mode))} onChange={(v) => onQty(v)} addonAfter={unit} style={{ width: 170 }} />
              <b>{cover === null ? tr("ไม่มียอดขาย 6 เดือน") : tr("ใช้ได้ {0} เดือน", cover)}</b>
            </Space>
          )}
        </Card>

        <Card size="small" title={tr("ยอดขายรายเดือน ({0})", unit)} extra={<Segmented size="small" value={span} onChange={(v) => setSpan(v as 6 | 12)} options={[{ value: 6, label: tr("6 เดือน") }, { value: 12, label: tr("12 เดือน") }]} />}>
          <SalesChart months={months} unitNum={unitNum} />
          <Typography.Text type="secondary">{tr("รวม {0} เดือน: {1} {2}", span, qty(Math.round((months.reduce((t: number, m: any) => t + m.qtyBase, 0) / unitNum) * 10) / 10), unit)}</Typography.Text>
        </Card>

        <Card size="small" title={tr("ผู้ขายที่เคยซื้อ")}>
          <Table scroll={{ x: "max-content" }}
            rowKey="id"
            size="small"
            pagination={false}
            loading={hist.loading}
            dataSource={hist.data?.suppliers || []}
            columns={[
              { title: tr("ผู้ขาย"), render: (_, s: any) => <>{s.name} {s.main && <Tag color="green">{tr("ผู้ขายหลัก")}</Tag>}</> },
              { title: tr("ซื้อแล้ว (ครั้ง)"), dataIndex: "times", align: "right" },
              { title: tr("ล่าสุด"), dataIndex: "lastAt", render: day },
              { title: tr("ราคาล่าสุด/{0}", unit), align: "right", render: (_, s: any) => (s.perBase === null ? "-" : money(s.perBase * unitNum)) },
              { title: "", render: (_, s: any) => canOrder && r.purchaseUnit && s.active && <Button size="small" onClick={() => { onQty(qtyValue || suggestOf(r, mode) || 1, { id: s.id, name: s.name, perBase: s.perBase }); onClose(); }}>{tr("สั่งซื้อเจ้านี้")}</Button> },
            ]}
          />
        </Card>

        {hist.data?.decisions?.length > 0 && (
          <Card size="small" title={tr("ประวัติสั่งเกิน / ต่างจากแนะนำ")}>
            <Table scroll={{ x: "max-content" }}
              rowKey="id"
              size="small"
              pagination={{ pageSize: 5, hideOnSinglePage: true }}
              dataSource={hist.data.decisions}
              columns={[
                { title: tr("วันที่สั่ง"), dataIndex: "at", render: day },
                { title: "PO", render: (_, d: any) => <><Link href={`/page/purchasing/pos/${d.poId}`}>{d.poNo}</Link>{d.status === "cancelled" && <Tag style={{ marginLeft: 4 }}>{tr("ยกเลิก")}</Tag>}</> },
                { title: tr("แนะนำ → สั่ง"), render: (_, d: any) => <span style={{ color: d.suggested !== null && d.qty > d.suggested ? "#531dab" : undefined }}>{d.suggested === null ? "-" : qty(d.suggested)} → <b>{qty(d.qty)}</b> {d.unitName}</span> },
                { title: tr("พอขาย"), render: (_, d: any) => (d.coverAfter === null ? "-" : tr("{0} เดือน", d.coverAfter)) },
                { title: tr("เหตุผล"), dataIndex: "reason" },
                { title: tr("โดย"), dataIndex: "by" },
              ]}
            />
          </Card>
        )}

        <Card size="small" title={tr("ประวัติราคาซื้อและดีล")}>
          <Table scroll={{ x: "max-content" }}
            rowKey="id"
            size="small"
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            loading={hist.loading}
            dataSource={hist.data?.purchases || []}
            locale={{ emptyText: tr("ยังไม่เคยรับของสินค้านี้ผ่าน PO ในระบบ") }}
            columns={[
              { title: tr("วันที่รับ"), dataIndex: "at", render: day },
              { title: "PO", render: (_, p: any) => <Link href={`/page/purchasing/pos/${p.poId}`}>{p.poNo}</Link> },
              { title: tr("ผู้ขาย"), dataIndex: "supplier" },
              { title: tr("ดีล"), render: (_, p: any) => (p.deal ? <Tag color="green">{p.deal}</Tag> : "-") },
              { title: tr("จำนวน"), align: "right", render: (_, p: any) => <>{qty(p.qty)} {p.unitName}{p.free ? tr(" + แถม {0}", qty(p.free)) : ""}</> },
              { title: tr("ราคาสุทธิ/หน่วย"), align: "right", render: (_, p: any) => money(p.price) },
            ]}
          />
        </Card>
        <Typography.Text type="secondary">{tr("ราคาซื้อล่าสุดต่อ{0}: {1}", unit, money(lastPriceOf(r)))}</Typography.Text>
      </Space>
    </Drawer>
  );
}
