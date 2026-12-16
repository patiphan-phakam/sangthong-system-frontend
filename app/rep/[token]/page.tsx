"use client";
// หน้าที่ผู้แทนเห็นจากลิงก์ (ไม่ต้อง login) — spec 4.2: แก้จำนวน/ราคา/วันส่ง, ไม่มีของ, ยาทดแทน, เพิ่มยา, เสนอโปร แล้วส่งกลับ
import { LangSwitch } from "@/app/lib/pif/lang-switch";
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Collapse, DatePicker, Empty, Input, InputNumber, message, Result, Select, Space, Spin, Table, Tag, Typography } from "antd";
import axios from "axios";
import dayjs from "dayjs";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { dateTime, money, PO_STATUS, qty } from "@/app/lib/pif/labels";
import { ProductPicker, useProductNames } from "@/app/lib/pif/pickers";
import { RepProposalCard } from "@/app/lib/pif/rep-proposals";

import { RepReturnsCard } from "@/app/lib/pif/rep-returns";

const api = axios.create({ baseURL: "/svc/purchasing/public" });
const err = (e: any) => trMsg(e?.response?.data?.message) || tr("เกิดข้อผิดพลาด");

// ผู้แทนแจ้งจัดส่ง: เลขบิล / ขนส่ง / วันถึง — ร้านเห็นในหน้า PO และหน้ารับสินค้าเติมเลขบิลให้
function ShipmentForm({ token, po, onSent }: { token: string; po: any; onSent: () => void }) {
  const [f, setF] = useState<{ invoiceNo: string; carrier: string; trackingNo: string; shippedDate: any; etaDate: any; note: string }>({ invoiceNo: "", carrier: "", trackingNo: "", shippedDate: dayjs(), etaDate: null, note: "" });
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!f.invoiceNo.trim()) return void message.warning(tr("ใส่เลขที่บิล / ใบส่งของ"));
    setBusy(true);
    try {
      await api.post(`/rep/${token}/pos/${po.id}/shipments`, { ...f, shippedDate: f.shippedDate ? f.shippedDate.format("YYYY-MM-DD") : undefined, etaDate: f.etaDate ? f.etaDate.format("YYYY-MM-DD") : undefined });
      message.success(tr("แจ้งจัดส่งแล้ว ร้านจะเห็นเลขบิลตอนรับของ"));
      setF({ invoiceNo: "", carrier: "", trackingNo: "", shippedDate: dayjs(), etaDate: null, note: "" });
      onSent();
    } catch (e) {
      message.error(err(e));
    }
    setBusy(false);
  };
  return (
    <Card size="small" title={tr("แจ้งจัดส่ง")} style={{ marginTop: 8 }}>
      {po.shipments?.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          {po.shipments.map((s: any) => (
            <div key={s.id} style={{ fontSize: 13 }}>
              <Tag color="blue">{tr("บิล")}{" "}{s.invoiceNo}</Tag>
              {s.carrier || "-"}{s.trackingNo ? ` · ${s.trackingNo}` : ""}{s.etaDate ? tr(" · ถึง {0}", dayjs(s.etaDate).format("DD/MM/YYYY")) : ""}{" "}{tr("· แจ้งเมื่อ")}{" "}{dateTime(s.createdAt)}
            </div>
          ))}
        </div>
      )}
      <Space wrap>
        <Input placeholder={tr("เลขที่บิล / ใบส่งของ *")} value={f.invoiceNo} onChange={(e) => setF({ ...f, invoiceNo: e.target.value })} style={{ width: 200 }} />
        <Input placeholder={tr("ขนส่ง (เช่น รถบริษัท, Kerry)")} value={f.carrier} onChange={(e) => setF({ ...f, carrier: e.target.value })} style={{ width: 200 }} />
        <Input placeholder={tr("เลขพัสดุ (ถ้ามี)")} value={f.trackingNo} onChange={(e) => setF({ ...f, trackingNo: e.target.value })} style={{ width: 170 }} />
        <DatePicker placeholder={tr("วันที่ส่ง")} format="DD/MM/YYYY" value={f.shippedDate} onChange={(v) => setF({ ...f, shippedDate: v })} />
        <DatePicker placeholder={tr("คาดว่าถึง")} format="DD/MM/YYYY" value={f.etaDate} onChange={(v) => setF({ ...f, etaDate: v })} />
        <Input placeholder={tr("หมายเหตุ")} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} style={{ width: 220 }} />
        <Button type="primary" loading={busy} onClick={send}>{tr("แจ้งจัดส่ง")}</Button>
      </Space>
    </Card>
  );
}

function PoEditor({ token, po, names, onSent }: { token: string; po: any; names: Record<string, string>; onSent: () => void }) {
  const last = po.rounds[po.rounds.length - 1];
  const [lines, setLines] = useState<any[]>(() => JSON.parse(JSON.stringify(last?.lines || po.lines)));
  const [note, setNote] = useState("");
  const [promo, setPromo] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (i: number, patch: any) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const send = async () => {
    setBusy(true);
    try {
      await api.post(`/rep/${token}/pos/${po.id}/rounds`, { lines, note, promo });
      message.success(tr("ส่งกลับให้ร้านแล้ว"));
      onSent();
    } catch (e) {
      message.error(err(e));
    }
    setBusy(false);
  };

  return (
    <>
      <Table
        rowKey={(_, i) => String(i)}
        size="small"
        pagination={false}
        dataSource={lines}
        scroll={{ x: 760 }}
        columns={[
          { title: tr("สินค้า"), width: 220, render: (_, l: any) => <>{names[l.proId] || l.proId}{l.isNew ? <Tag color="blue">{tr("เพิ่ม")}</Tag> : null}{l.isFree ? <Tag>{tr("ของแถม")}</Tag> : null}</> },
          { title: tr("จำนวน"), width: 110, render: (_, l: any, i) => <InputNumber min={0} disabled={!po.canReply || l.status === "out"} value={l.qty} onChange={(v) => set(i, { qty: v ?? 0 })} addonAfter={l.unitName} style={{ width: 150 }} /> },
          { title: tr("ราคา/หน่วย"), width: 110, render: (_, l: any, i) => <InputNumber min={0} disabled={!po.canReply || l.status === "out" || l.isFree} value={l.price} onChange={(v) => set(i, { price: v ?? 0 })} /> },
          { title: tr("วันส่ง"), width: 140, render: (_, l: any, i) => <DatePicker disabled={!po.canReply} format="DD/MM/YYYY" value={l.eta ? dayjs(l.eta) : null} onChange={(v) => set(i, { eta: v ? v.format("YYYY-MM-DD") : null })} /> },
          {
            title: tr("สถานะ"),
            width: 150,
            render: (_, l: any, i) => (
              <Select disabled={!po.canReply} value={l.status} style={{ width: 140 }} onChange={(v) => set(i, { status: v })} options={[{ value: "ok", label: tr("ส่งได้") }, { value: "out", label: tr("ไม่มีของ/ส่งไม่ได้") }]} />
            ),
          },
          {
            title: tr("ยาทดแทน / หมายเหตุ"),
            render: (_, l: any, i) =>
              po.canReply ? (
                <Space direction="vertical" size={2} style={{ width: "100%" }}>
                  <ProductPicker value={l.subProId || undefined} onChange={(v) => set(i, { subProId: v })} placeholder={tr("ส่งยาทดแทน (ถ้ามี)")} style={{ width: 240 }} />
                  <Input size="small" value={l.note} placeholder={tr("หมายเหตุ")} onChange={(e) => set(i, { note: e.target.value })} />
                </Space>
              ) : (
                <>{l.subProId ? <Tag color="purple">{tr("ทดแทนด้วย")}{" "}{names[l.subProId] || l.subProId}</Tag> : null}{l.note}</>
              ),
          },
        ]}
      />
      {po.canReply && (
        <Space direction="vertical" style={{ width: "100%", marginTop: 12 }}>
          <Button icon={<PlusOutlined />} onClick={() => setLines((ls) => [...ls, { proId: undefined, unitName: tr("หน่วย"), unitNum: 1, qty: 1, price: 0, status: "ok", isNew: true }])}>{tr("เพิ่มยาที่ร้านไม่ได้สั่ง")}</Button>
          {lines.filter((l) => l.isNew).map((l, k) => {
            const i = lines.indexOf(l);
            return (
              <Space key={k} wrap>
                <ProductPicker value={l.proId} onChange={(v) => set(i, { proId: v })} style={{ width: 300 }} />
                <Input placeholder={tr("หน่วย")} value={l.unitName} style={{ width: 100 }} onChange={(e) => set(i, { unitName: e.target.value })} />
                <Button danger type="text" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>{tr("ลบ")}</Button>
              </Space>
            );
          })}
          <Input.TextArea rows={2} placeholder={tr("เสนอโปร (ถ้ามี) เช่น ซื้อครบ 10 ลัง แถม 1")} value={promo} onChange={(e) => setPromo(e.target.value)} />
          <Input.TextArea rows={2} placeholder={tr("หมายเหตุถึงร้าน")} value={note} onChange={(e) => setNote(e.target.value)} />
          <Button type="primary" size="large" loading={busy} onClick={send} disabled={lines.some((l) => l.isNew && !l.proId)}>{tr("ส่งกลับให้ร้าน")}</Button>
        </Space>
      )}
    </>
  );
}

export default function RepPage() {
  const { token } = useParams() as { token: string };
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string>();
  const load = useCallback(() => {
    api.get(`/rep/${token}`).then((r) => setData(r.data)).catch((e) => setError(err(e)));
  }, [token]);
  useEffect(load, [load]);
  const names = useProductNames((data?.pos || []).flatMap((p: any) => [...p.lines.map((l: any) => l.proId), ...p.rounds.flatMap((r: any) => r.lines.map((l: any) => l.subProId || l.proId))]));

  if (error) return <Result status="warning" title={error} />;
  if (!data) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  return (
    // พื้นหลังสว่างเสมอ — ผู้แทนเปิดจากมือถือที่ตั้งโหมดมืดได้
    <div style={{ background: "#f0f2f5", minHeight: "100vh", colorScheme: "light" }}>
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
      <Card style={{ marginBottom: 12 }}>
        <div style={{ float: "right" }}><LangSwitch /></div>
        <Typography.Title level={4} style={{ margin: 0 }}>{tr("ใบสั่งซื้อจาก")}{" "}{data.shop}</Typography.Title>
        <Typography.Text type="secondary">{tr("ถึง")}{" "}{data.rep.name} · {data.supplier.name}{" "}{tr("· แผนก")}{" "}{data.department}{" "}{tr("· ลิงก์ใช้ได้ถึง")}{" "}{dateTime(data.expiresAt)}
        </Typography.Text>
      </Card>
      <RepReturnsCard token={token} />
      {!data.pos.length ? (
        <Card><Empty description={tr("ยังไม่มีใบสั่งซื้อที่รอคุณตอบ")} /></Card>
      ) : (
        <Collapse
          style={{ background: "#fff" }}
          defaultActiveKey={data.pos.filter((p: any) => p.canReply).map((p: any) => p.id)}
          items={data.pos.map((p: any) => ({
            key: p.id,
            label: (
              <Space wrap>
                <b>{p.no}</b>
                <Tag color={PO_STATUS[p.status]?.color}>{p.status === "replied" ? tr("ส่งแล้ว รอร้านตอบ") : PO_STATUS[p.status]?.label}</Tag>
                <Typography.Text type="secondary">{tr("ส่งเมื่อ")}{" "}{dateTime(p.sentAt)} · {p.rounds.length}{" "}{tr("รอบ")}</Typography.Text>
                {p.canReply && <Tag color="orange">{tr("รอคุณตอบ")}</Tag>}
              </Space>
            ),
            children: (
              <>
                {!p.canReply && <Alert style={{ marginBottom: 8 }} type="info" showIcon message={p.status === "replied" ? tr("ส่งกลับแล้ว รอร้านยืนยันหรือแก้กลับ") : tr("ร้านยืนยันแล้ว")} />}
                <PoEditor token={token} po={p} names={names} onSent={load} />
                {p.canShip && <ShipmentForm token={token} po={p} onSent={load} />}
                <Typography.Text type="secondary" style={{ display: "block", marginTop: 8 }}>{tr("ยอดรวมโดยประมาณ")}{" "}{money(p.lines.reduce((s: number, l: any) => s + (l.isFree ? 0 : l.qty * l.price), 0))}{" "}{tr("บาท (ก่อน VAT) · จำนวน")}{" "}{qty(p.lines.length)}{" "}{tr("รายการ")}</Typography.Text>
              </>
            ),
          }))}
        />
      )}
      <div style={{ marginTop: 12 }}>
        <RepProposalCard token={token} poOptions={data.pos.map((p: any) => ({ id: p.id, no: p.no }))} proIds={Array.from(new Set(data.pos.flatMap((p: any) => p.lines.map((l: any) => l.proId)))) as string[]} names={names} />
      </div>
    </div>
    </div>
  );
}
