"use client";
// แก้ไขบิลที่ชำระแล้ว (VAL-0025 R23-E1, Q-0387) — เลขเดิม เก็บประวัติ · เหตุผลไม่บังคับ · ใบ VAT ยอดเปลี่ยน = ใบลดหนี้/ใบเพิ่มหนี้อัตโนมัติ
// API: POST /svc/sales/sales/:id/edit/preview, POST /svc/sales/sales/:id/edit, GET /svc/sales/sales/:id/revisions
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, Descriptions, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography } from "antd";
import { useEffect, useRef, useState } from "react";
import { run, useLoad } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { baht, TERMINAL_KEY } from "@/app/lib/pif/pos";

interface Unit { id: string; name: string; factor: number }
interface Line { key: string; productId: string; name: string; code: string; units: Unit[]; productUnitId: string; qty: number; unitPrice: number | null; discountPerUnit: number; free?: boolean; freeReason?: string | null; promoId?: string | null; lotNo?: string | null; labelUsage?: string | null }

let seq = 0;
const newKey = () => `e${Date.now()}${seq++}`;
const unitsOf = (units: any[]): Unit[] =>
  (units || []).filter((u) => u.status !== "inactive" && u.canSell !== false)
    .map((u) => ({ id: u.id, name: u.label || u.name || u.uom?.nameTh || u.uomName || "", factor: Number(u.factorToBase) }))
    .sort((a, b) => a.factor - b.factor);

export const openAdjustPrint = (saleId: string, rev: number) => window.open(`/print/pos-adjust/${saleId}/${rev}`, "_blank", "width=900,height=1000");
const ADJ: Record<string, string> = { credit_note: tr("ใบลดหนี้"), debit_note: tr("ใบเพิ่มหนี้") };
const FIELD: Record<string, string> = { billDiscount: tr("ส่วนลดท้ายบิล"), note: tr("หมายเหตุ") };

// สิ่งที่เปลี่ยน → ข้อความสั้น
export function changeText(c: any) {
  if (c.kind === "add") return `+ ${c.name} ${c.qty} ${c.unitName}`;
  if (c.kind === "remove") return `− ${c.name} ${c.qty} ${c.unitName}`;
  if (c.kind === "header") return `${FIELD[c.field] || c.field}: ${c.from ?? "-"} → ${c.to ?? "-"}`;
  const parts: string[] = [];
  if (c.qty) parts.push(`${tr("จำนวน")} ${c.qty.from} → ${c.qty.to}`);
  if (c.unitPrice) parts.push(`${tr("ราคา")} ${baht(c.unitPrice.from)} → ${baht(c.unitPrice.to)}`);
  if (c.discountPerUnit) parts.push(`${tr("ลด/หน่วย")} ${baht(c.discountPerUnit.from)} → ${baht(c.discountPerUnit.to)}`);
  return `${c.name} (${c.unitName}): ${parts.join(", ") || `${tr("ยอด")} ${baht(c.lineTotal?.from)} → ${baht(c.lineTotal?.to)}`}`;
}

// mode "discount" = ลดราคา (CN) — SRC-0115 ข้อ 10: แก้ได้แค่ "ลด/หน่วย" (+ ลด % ทุกรายการ) จำนวน/หน่วย/ราคาคงเดิม · บิล VAT = ใบลดหนี้อัตโนมัติ · ใช้ endpoint แก้ไขบิลเดียวกัน
export function BillEditModal({ api, sale, setup, open, onClose, onDone, mode = "edit" }: { api: any; sale: any; setup: any; open: boolean; onClose: () => void; onDone: () => void; mode?: "edit" | "discount" }) {
  const disc = mode === "discount";
  const [pct, setPct] = useState<number | null>(null);
  const [base, setBase] = useState<Record<string, number>>({}); // ลด/หน่วย เดิมของแต่ละบรรทัด
  const [lines, setLines] = useState<Line[]>([]);
  const [billDiscount, setBillDiscount] = useState(0);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [terminalId, setTerminalId] = useState("");
  const [method, setMethod] = useState("CASH");
  const [ref, setRef] = useState("");
  const [control, setControl] = useState<Record<string, string>>({});
  const [pv, setPv] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opts, setOpts] = useState<any[]>([]);
  const timer = useRef<any>(null);
  const terminals = (setup?.terminals || []).filter((t: any) => t.active && t.branchId === sale?.branchId);
  const methods = (setup?.paymentMethods || []).filter((m: any) => m.active && m.kind !== "credit");

  // โหลดบรรทัดเดิม + หน่วยที่เลือกได้ของสินค้า
  useEffect(() => {
    if (!open || !sale) return;
    setReason(""); setRef(""); setMethod("CASH"); setControl({}); setPv(null); setErr(null); setPct(null);
    setBillDiscount(Number(sale.billDiscount) || 0); setNote(sale.note || "");
    const mine = localStorage.getItem(TERMINAL_KEY);
    setTerminalId(terminals.some((t: any) => t.id === mine) ? mine! : sale.terminalId);
    const ids = Array.from(new Set(sale.lines.map((l: any) => l.productId).filter(Boolean))) as string[];
    Promise.all(ids.map((id) => api.master.get(`/products/${id}`).then((r: any) => r.data).catch(() => null))).then((ps) => {
      const ls: Line[] = sale.lines.map((l: any) => {
        const p = ps.find((x: any) => x?.id === l.productId);
        const units = p ? unitsOf(p.units) : [];
        return {
          key: newKey(), productId: l.productId, name: l.name, code: l.productCode,
          units: units.some((u) => u.id === l.unitId) ? units : [{ id: l.unitId, name: l.unitName, factor: Number(l.factorToBase) }, ...units],
          productUnitId: l.unitId, qty: Number(l.qty), unitPrice: l.lineType === "free_gift" ? null : Number(l.unitPrice), discountPerUnit: Number(l.discountPerUnit) || 0,
          free: l.lineType === "free_gift", freeReason: l.freeReason, promoId: l.promotionId, lotNo: l.lotNo, labelUsage: l.labelUsage,
        };
      });
      setLines(ls);
      setBase(Object.fromEntries(ls.map((l) => [l.key, l.discountPerUnit])));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sale?.id, sale?.revision]);

  const body = () => ({
    lines: lines.map((l) => ({ productUnitId: l.productUnitId, qty: l.qty, unitPrice: l.free ? undefined : l.unitPrice, discountPerUnit: l.free ? 0 : l.discountPerUnit, free: l.free || undefined, freeReason: l.freeReason || undefined, promoId: l.promoId || undefined, lotNo: l.lotNo || undefined, labelUsage: l.labelUsage || undefined })),
    billDiscount, note,
  });
  const key = JSON.stringify([lines.map((l) => [l.productUnitId, l.qty, l.unitPrice, l.discountPerUnit]), billDiscount, note]);
  useEffect(() => {
    if (!open || !lines.length) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const r = await api.sales.post(`/sales/${sale.id}/edit/preview`, body());
        setPv(r.data); setErr(null);
      } catch (e: any) { setPv(null); setErr(e?.response?.data?.message || e?.message || tr("คิดยอดไม่ได้")); }
    }, 350);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, open]);

  const set = (k: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...patch } : l)));
  // ลด % ทุกรายการ (จากราคาขาย ไม่รวมของแถม) — ทับค่าที่กรอกรายบรรทัด
  const applyPct = (v: number | null) => {
    setPct(v);
    setLines((ls) => ls.map((l) => (l.free || l.unitPrice == null ? l : { ...l, discountPerUnit: Math.min(l.unitPrice, Math.round(((base[l.key] || 0) + (l.unitPrice - (base[l.key] || 0)) * (Number(v) || 0) / 100) * 100) / 100) })));
  };
  const search = async (q: string) => {
    if (q.trim().length < 2) return setOpts([]);
    const r = await api.master.get("/products", { params: { q: q.trim(), take: 12, status: "active" } }).catch(() => null);
    setOpts((r?.data?.rows || []).map((p: any) => ({ value: p.id, label: `${p.code} ${p.nameTh}`, product: p })));
  };
  const add = (_: string, o: any) => {
    const units = unitsOf(o.product.units);
    if (!units.length) return;
    setLines((ls) => [...ls, { key: newKey(), productId: o.product.id, name: o.product.nameTh, code: o.product.code, units, productUnitId: units[0].id, qty: 1, unitPrice: null, discountPerUnit: 0 }]);
    setOpts([]);
  };

  const m = methods.find((x: any) => x.code === method);
  const ctlFields = pv?.control?.fields ? Object.entries(pv.control.fields).filter(([, v]) => v !== "off") : [];
  const changed = (pv?.changes || []).length > 0;
  const submit = async () => {
    setBusy(true);
    const r = await run(api.sales.post(`/sales/${sale.id}/edit`, {
      ...body(), terminalId, reason: reason.trim() || undefined, expectRevision: sale.revision ?? 0,
      settle: pv?.settle ? [{ method, amount: pv.settle.amount, ref: ref.trim() || undefined }] : undefined,
      control: ctlFields.length ? control : undefined,
    }), disc ? tr("ลดราคาแล้ว") : tr("แก้ไขบิลแล้ว"));
    setBusy(false);
    if (!r) return;
    if (pv?.adjKind) openAdjustPrint(sale.id, (r as any).revision);
    onDone();
  };

  return (
    <Modal open={open} onCancel={onClose} width={980} title={disc ? tr("ลดราคา (CN) บิล {0}", sale?.docNo) : tr("แก้ไขบิล {0} (ครั้งที่ {1})", sale?.docNo, (sale?.revision ?? 0) + 1)}
      okText={disc ? tr("บันทึกลดราคา") : tr("บันทึกการแก้ไข")} onOk={submit}
      okButtonProps={{ loading: busy, disabled: !pv || !changed || !terminalId || (disc && !(pv?.deltaTotal < 0)) || (pv?.settle && (!m || (m.needsRef && !ref.trim()))) }}>
      {disc && (
        <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("ลดราคาสินค้าโดยไม่ต้องคืนของ — ใส่ \"ลด/หน่วย\" เพิ่มรายบรรทัด หรือ % ทุกรายการ · บิลมี VAT = ออกใบลดหนี้อัตโนมัติ · บิลลงบัญชี = ลดหนี้ที่ลูกหนี้ · บิลจ่ายแล้ว = คืนเงินส่วนต่าง")}
          description={<Space>{tr("ลดทุกรายการ")}<InputNumber min={0} max={100} value={pct} onChange={(v) => applyPct(v as number | null)} addonAfter="%" style={{ width: 130 }} /></Space>} />
      )}
      <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
        {tr("เลขที่บิลเดิม · ลูกค้า ชนิดเอกสาร และ VAT เปลี่ยนไม่ได้ (ต้องการเปลี่ยน = ยกเลิกบิลแล้วออกใหม่) · ส่วนลดจากโปร/แต้มคงยอดเดิม")}
      </Typography.Paragraph>
      <Table size="small" rowKey="key" pagination={false} dataSource={lines}
        columns={[
          { title: tr("สินค้า"), render: (_, l: Line) => <>{l.name} <Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.code}</Typography.Text>{l.free && <Tag color="magenta" style={{ marginLeft: 4 }}>{tr("แถม")}</Tag>}</> },
          { title: tr("หน่วย"), width: 130, render: (_, l: Line) => <Select size="small" disabled={disc} value={l.productUnitId} style={{ width: 120 }} onChange={(v) => set(l.key, { productUnitId: v, unitPrice: null })} options={l.units.map((u) => ({ value: u.id, label: u.name }))} /> },
          { title: tr("จำนวน"), width: 100, render: (_, l: Line) => <InputNumber size="small" disabled={disc} min={0.001} value={l.qty} onChange={(v) => v && set(l.key, { qty: Number(v) })} style={{ width: 90 }} /> },
          { title: tr("ราคา"), width: 120, render: (_, l: Line) => (l.free ? "0.00" : <InputNumber size="small" disabled={disc} min={0} value={l.unitPrice ?? undefined} placeholder={tr("ราคาระบบ")} onChange={(v) => set(l.key, { unitPrice: v === null ? null : Number(v) })} style={{ width: 110 }} />) },
          { title: tr("ลด/หน่วย"), width: 100, render: (_, l: Line) => (l.free ? "" : <InputNumber size="small" min={disc ? base[l.key] || 0 : 0} max={l.unitPrice ?? undefined} value={l.discountPerUnit} onChange={(v) => set(l.key, { discountPerUnit: Number(v) || 0 })} style={{ width: 90 }} />) },
          { title: tr("รวม"), align: "right", render: (_, l: Line, i) => (pv?.lines?.[i] ? baht(pv.lines[i].lineTotal) : "") },
          { title: "", width: 40, render: (_, l: Line) => <Button size="small" type="text" danger icon={<DeleteOutlined />} disabled={disc || lines.length <= 1} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} /> },
        ]}
      />
      <Space wrap style={{ marginTop: 8, display: disc ? "none" : undefined }}>
        <Select showSearch filterOption={false} value={null as any} placeholder={tr("เพิ่มสินค้า (พิมพ์รหัส/ชื่อ)")} style={{ width: 340 }} onSearch={search} onSelect={add} options={opts} notFoundContent={null} />
        <span>{tr("ส่วนลดท้ายบิล")}</span><InputNumber min={0} value={billDiscount} onChange={(v) => setBillDiscount(Number(v) || 0)} style={{ width: 110 }} />
        <Input placeholder={tr("หมายเหตุบิล")} value={note} onChange={(e) => setNote(e.target.value)} style={{ width: 240 }} />
      </Space>
      {err && <Alert type="error" showIcon style={{ marginTop: 8 }} message={err} />}
      {pv && (
        <>
          <Descriptions size="small" bordered column={2} style={{ marginTop: 12 }}>
            <Descriptions.Item label={tr("ยอดเดิม")}>{baht(pv.before.header.total)}</Descriptions.Item>
            <Descriptions.Item label={tr("ยอดใหม่")}><b>{baht(pv.after.header.total)}</b></Descriptions.Item>
            <Descriptions.Item label={tr("ส่วนต่าง")}><b style={{ color: pv.deltaTotal < 0 ? "#cf1322" : undefined }}>{pv.deltaTotal > 0 ? "+" : ""}{baht(pv.deltaTotal)}</b>{pv.deltaVat ? ` (VAT ${baht(pv.deltaVat)})` : ""}</Descriptions.Item>
            <Descriptions.Item label={tr("เอกสาร")}>{pv.adjKind ? <Tag color="blue">{tr("ออก{0}อัตโนมัติ", ADJ[pv.adjKind])}</Tag> : tr("ไม่ต้องออกเอกสารปรับปรุง")}</Descriptions.Item>
            <Descriptions.Item label={tr("สิ่งที่เปลี่ยน")} span={2}>{changed ? pv.changes.map((c: any, i: number) => <div key={i}>{changeText(c)}</div>) : <Typography.Text type="secondary">{tr("ยังไม่มีอะไรเปลี่ยน")}</Typography.Text>}</Descriptions.Item>
          </Descriptions>
          {pv.ar && <Alert type="info" showIcon style={{ marginTop: 8 }} message={pv.ar.kind === "invoice" ? tr("บิลลงบัญชี — ตั้งหนี้เพิ่ม {0} บาท ที่ลูกหนี้ (ครบกำหนดเท่าบิลเดิม)", baht(pv.ar.amount)) : tr("บิลลงบัญชี — ลดหนี้ {0} บาท (เครดิตของร้าน หักบิลที่หน้าลูกหนี้)", baht(pv.ar.amount))} />}
          {pv.settle && (
            <Space wrap style={{ marginTop: 8 }}>
              <b>{pv.settle.direction === "collect" ? tr("รับเงินเพิ่ม {0} บาท", baht(pv.settle.amount)) : tr("คืนเงิน {0} บาท", baht(pv.settle.amount))}</b>
              <Select value={method} onChange={setMethod} style={{ width: 160 }} options={methods.map((x: any) => ({ value: x.code, label: x.name }))} />
              {m?.needsRef && <Input placeholder={tr("เลขอ้างอิง")} value={ref} onChange={(e) => setRef(e.target.value)} style={{ width: 160 }} />}
              <Typography.Text type="secondary">{tr("ลงกะที่เปิดอยู่ของเครื่องที่เลือก")}</Typography.Text>
            </Space>
          )}
          {ctlFields.length > 0 && (
            <Space wrap style={{ marginTop: 8 }}>
              <b>{tr("ยาควบคุมรายการใหม่")}</b>
              {ctlFields.map(([k, v]) => <Input key={k} placeholder={`${({ buyerName: tr("ชื่อผู้ซื้อ"), buyerIdNo: tr("เลขบัตรประชาชน"), pharmacist: tr("เภสัชกร"), reason: tr("เหตุผล/อาการ") } as any)[k] || k}${v === "required" ? " *" : ""}`} value={control[k] || ""} onChange={(e) => setControl({ ...control, [k]: e.target.value })} style={{ width: 180 }} />)}
            </Space>
          )}
        </>
      )}
      <Space wrap style={{ marginTop: 12 }}>
        <span>{tr("เครื่อง")}</span>
        <Select value={terminalId} onChange={setTerminalId} style={{ width: 200 }} options={terminals.map((t: any) => ({ value: t.id, label: `${t.code} ${t.name}` }))} />
        <Input placeholder={tr("เหตุผลที่แก้ (ไม่บังคับ)")} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} style={{ width: 360 }} />
      </Space>
    </Modal>
  );
}

// ประวัติการแก้ไขบิล (ใหม่ก่อน)
export function RevisionList({ api, sale }: { api: any; sale: any }) {
  const { data } = useLoad<any>(() => (api.ready && sale?.revision > 0 ? api.sales.get(`/sales/${sale.id}/revisions`) : null), [api, sale?.id, sale?.revision]);
  if (!sale?.revision) return <Typography.Text type="secondary">{tr("ยังไม่เคยแก้ไข")}</Typography.Text>;
  return (
    <Table size="small" rowKey="id" pagination={false} dataSource={data?.rows || []}
      columns={[
        { title: tr("ครั้งที่"), dataIndex: "revNo", width: 60 },
        { title: tr("เวลา / ผู้แก้"), render: (_, r: any) => <>{dateTime(r.at)}<div style={{ fontSize: 12 }}>{r.by}</div></> },
        { title: tr("สิ่งที่เปลี่ยน"), render: (_, r: any) => <>{(r.changes || []).map((c: any, i: number) => <div key={i} style={{ fontSize: 12 }}>{changeText(c)}</div>)}{r.reason && <div style={{ fontSize: 12 }}><b>{tr("เหตุผล")}</b>: {r.reason}</div>}</> },
        { title: tr("ยอด"), align: "right", render: (_, r: any) => <>{baht(r.before?.header?.total)} → <b>{baht(r.after?.header?.total)}</b><div style={{ fontSize: 12 }}>{Number(r.deltaTotal) > 0 ? "+" : ""}{baht(r.deltaTotal)}</div></> },
        { title: tr("เงิน / หนี้"), render: (_, r: any) => <>{(r.settle || []).map((p: any, i: number) => <div key={i} style={{ fontSize: 12 }}>{p.amount > 0 ? tr("รับเพิ่ม") : tr("คืนเงิน")} {p.name} {baht(Math.abs(p.amount))}</div>)}{Number(r.arDelta) !== 0 && <div style={{ fontSize: 12 }}>{Number(r.arDelta) > 0 ? tr("ตั้งหนี้เพิ่ม") : tr("ลดหนี้")} {baht(Math.abs(Number(r.arDelta)))}</div>}</> },
        { title: tr("เอกสาร"), render: (_, r: any) => (r.adjDocNo ? <Button size="small" icon={<PrinterOutlined />} onClick={() => openAdjustPrint(sale.id, r.revNo)}>{ADJ[r.adjKind]} {r.adjDocNo}</Button> : "") },
      ]}
    />
  );
}
