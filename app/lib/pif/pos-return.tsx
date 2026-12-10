"use client";
// รับคืนสินค้าบางรายการจากบิลที่ชำระแล้ว (สิทธิ์ sale.return) → ใบลดหนี้ CN + คืนเงิน + คืนสต๊อก/พักตรวจ + ถอน/คืนแต้ม
// ยอดคืนคิดที่ service sales (POST /sales/:id/returns/preview) — หน้าเว็บไม่คิดเอง
import { tr } from "@/app/lib/pif/i18n";
import { PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Descriptions, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { run } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { baht, TERMINAL_KEY } from "@/app/lib/pif/pos";

const q3 = (v: number) => Math.round(v * 1000) / 1000;

// จำนวนที่คืนไปแล้วต่อบรรทัด
export function returnedQty(sale: any): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of sale?.returns || []) if (!r.voided) for (const l of r.lines || []) out[l.saleLineId] = q3((out[l.saleLineId] || 0) + Number(l.qty));
  return out;
}

export function hasReturnable(sale: any) {
  const done = returnedQty(sale);
  return (sale?.lines || []).some((l: any) => Number(l.qty) - (done[l.id] || 0) > 0.0005);
}

export const openReturnPrint = (id: string) => window.open(`/print/pos-return/${id}`, "_blank", "width=420,height=700");
export const openCreditNoteA4 = (id: string) => window.open(`/print/pos-credit-note/${id}`, "_blank", "width=900,height=1000");
// บิลมีใบกำกับเต็มรูป (ใช้อยู่ตอนรับคืน) → ใบคืนพิมพ์เป็นใบลดหนี้เต็มรูป A4 ได้ (service ตัดสินจากเวลาออก/ยกเลิกใบกำกับ)
const hadFullInvoice = (sale: any, r: any) => (sale?.taxInvoices || []).some((t: any) => +new Date(t.issuedAt) <= +new Date(r.createdAt) && (t.status === "issued" || +new Date(t.voidedAt) > +new Date(r.createdAt)));

export function ReturnModal({ api, sale, setup, open, onClose, onDone }: { api: any; sale: any; setup: any; open: boolean; onClose: () => void; onDone: (ret: any) => void }) {
  const done = useMemo(() => returnedQty(sale), [sale]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [restock, setRestock] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState("CASH");
  const [ref, setRef] = useState("");
  const [terminalId, setTerminalId] = useState<string>("");
  const [calc, setCalc] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const terminals = (setup?.terminals || []).filter((t: any) => t.active && t.branchId === sale?.branchId);
  const methods = (setup?.paymentMethods || []).filter((m: any) => m.active);

  useEffect(() => {
    if (!open) return;
    setQty({}); setRestock({}); setReason(""); setMethod("CASH"); setRef(""); setCalc(null); setErr(null);
    const mine = localStorage.getItem(TERMINAL_KEY);
    setTerminalId(terminals.some((t: any) => t.id === mine) ? mine! : sale?.terminalId || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sale?.id]);

  const picked = Object.entries(qty).filter(([, v]) => Number(v) > 0).map(([saleLineId, v]) => ({ saleLineId, qty: Number(v), restock: restock[saleLineId] !== false }));
  const key = JSON.stringify(picked.map((p) => [p.saleLineId, p.qty]));
  useEffect(() => {
    if (!open || !picked.length) { setCalc(null); setErr(null); return; }
    let stop = false;
    const t = setTimeout(async () => {
      try {
        const r = await api.sales.post(`/sales/${sale.id}/returns/preview`, { lines: picked });
        if (!stop) { setCalc(r.data); setErr(null); }
      } catch (e: any) {
        if (!stop) { setCalc(null); setErr(e?.response?.data?.message || String(e)); }
      }
    }, 250);
    return () => { stop = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, open]);

  const m = methods.find((x: any) => x.code === method);
  const submit = async () => {
    setBusy(true);
    const total = calc?.total || 0;
    const r = await run(api.sales.post(`/sales/${sale.id}/returns`, { terminalId, reason, lines: picked, refunds: total > 0 ? [{ method, amount: total, ref: ref || undefined }] : [] }), tr("ออกใบรับคืนแล้ว"));
    setBusy(false);
    if (r) onDone(r);
  };

  return (
    <Modal open={open} onCancel={onClose} width={820} title={tr("รับคืนสินค้า — บิล {0}", sale?.docNo || "")}
      okText={tr("ยืนยันรับคืน / คืนเงิน")} okButtonProps={{ disabled: !calc || !reason.trim() || !terminalId || (m?.needsRef && calc.total > 0 && !ref.trim()), loading: busy }} onOk={submit}>
      <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
        {tr("ใส่จำนวนที่ลูกค้าคืน — ราคาตามบิลเดิม ส่วนลดท้ายบิล/ส่วนลดจากแต้มแบ่งตามสัดส่วน · ไม่ติ๊ก \"เข้าสต๊อกขาย\" = ของเสีย/เปิดแล้ว เข้าสถานะพักตรวจ")}
      </Typography.Paragraph>
      <Table size="small" rowKey="id" pagination={false} dataSource={sale?.lines || []}
        columns={[
          { title: tr("สินค้า"), render: (_, l: any) => <>{l.name} <Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.productCode}</Typography.Text></> },
          { title: tr("ขาย"), align: "right", render: (_, l: any) => `${Number(l.qty)} ${l.unitName}` },
          { title: tr("คืนแล้ว"), align: "right", render: (_, l: any) => done[l.id] || "" },
          { title: tr("ราคาสุทธิ/หน่วย"), align: "right", render: (_, l: any) => baht(Number(l.unitPrice) - Number(l.discountPerUnit)) },
          {
            title: tr("คืน"), width: 120, render: (_, l: any) => {
              const left = q3(Number(l.qty) - (done[l.id] || 0));
              return left > 0 ? <InputNumber size="small" min={0} max={left} value={qty[l.id]} placeholder={`≤ ${left}`} style={{ width: 100 }} onChange={(v) => setQty((s) => ({ ...s, [l.id]: Number(v) || 0 }))} /> : <Tag>{tr("คืนครบแล้ว")}</Tag>;
            },
          },
          { title: tr("เข้าสต๊อกขาย"), align: "center", render: (_, l: any) => <Checkbox checked={restock[l.id] !== false} disabled={!(qty[l.id] > 0)} onChange={(e) => setRestock((s) => ({ ...s, [l.id]: e.target.checked }))} /> },
        ]}
      />
      <Space style={{ marginTop: 8 }}>
        <Button size="small" onClick={() => setQty(Object.fromEntries((sale?.lines || []).map((l: any) => [l.id, q3(Number(l.qty) - (done[l.id] || 0))]).filter(([, v]: any) => v > 0)))}>{tr("คืนทั้งหมดที่เหลือ")}</Button>
        <Button size="small" onClick={() => setQty({})}>{tr("ล้าง")}</Button>
      </Space>
      {err && <Alert type="error" showIcon message={err} style={{ marginTop: 8 }} />}
      <div style={{ display: "flex", gap: 16, marginTop: 12, flexWrap: "wrap" }}>
        <Space direction="vertical" style={{ flex: 1, minWidth: 300 }}>
          <Input.TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("เหตุผลที่คืน (ต้องกรอก)")} maxLength={300} />
          <Space wrap>
            <span>{tr("คืนเงินทาง")}</span>
            <Select value={method} onChange={setMethod} style={{ width: 160 }} options={methods.map((x: any) => ({ value: x.code, label: x.name }))} />
            <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={m?.needsRef ? tr("เลขอ้างอิง (ต้องกรอก)") : tr("เลขอ้างอิง")} style={{ width: 160 }} />
          </Space>
          <Space>
            <span>{tr("เครื่องที่รับคืน")}</span>
            <Select value={terminalId} onChange={setTerminalId} style={{ width: 200 }} options={terminals.map((t: any) => ({ value: t.id, label: `${t.code} ${t.name}` }))} />
          </Space>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("เงินคืนหักจากกะที่เปิดอยู่ของเครื่องนี้")}</Typography.Text>
        </Space>
        {(calc?.freeDeductDetail || []).length > 0 && (
          <Alert type="warning" showIcon style={{ maxWidth: 420 }} message={tr("คืนแล้วบิลไม่ถึงเกณฑ์โปร — หักมูลค่าของแถมตามทุน")}
            description={<>{calc.freeDeductDetail.map((d: any) => <div key={d.promotionId}>{tr("{0}: เหลือ {1} ชุด (เสีย {2} ชุด) ของแถมที่ต้องคืน {3} คืนแล้ว {4}", d.promoNo, d.keepSets, d.lostSets, d.owedBase, d.returnedBase)}{d.noCost ? tr(" · ไม่มีทุนของแถม — ไม่หัก") : ""}</div>)}<div>{tr("ให้ลูกค้าคืนของแถมมาด้วย (เลือกบรรทัดของแถม) แล้วจะไม่ถูกหัก")}</div></>} />
        )}
        <Descriptions size="small" column={1} bordered style={{ width: 300 }}>
          <Descriptions.Item label={tr("รวมรายการที่คืน")}>{baht(calc?.itemsTotal)}</Descriptions.Item>
          {Number(calc?.discount) > 0 && <Descriptions.Item label={tr("หักส่วนลดตามสัดส่วน")}>-{baht(calc.discount)}</Descriptions.Item>}
          {Number(calc?.freeDeduct) > 0 && <Descriptions.Item label={tr("หักมูลค่าของแถม (ไม่ถึงเกณฑ์โปร)")}>-{baht(calc.freeDeduct)}</Descriptions.Item>}
          {sale?.vatMode !== "none" && <Descriptions.Item label="VAT">{baht(calc?.vatAmount)}</Descriptions.Item>}
          <Descriptions.Item label={tr("คืนเงิน")}><b style={{ fontSize: 16 }}>{baht(calc?.total)}</b></Descriptions.Item>
          {sale?.customerId && Number(calc?.pointsReversed) > 0 && <Descriptions.Item label={tr("ถอนแต้มที่ได้")}>-{Number(calc.pointsReversed).toLocaleString()}</Descriptions.Item>}
          {sale?.customerId && Number(calc?.pointsRestored) > 0 && <Descriptions.Item label={tr("คืนแต้มที่ใช้")}>+{Number(calc.pointsRestored).toLocaleString()}</Descriptions.Item>}
        </Descriptions>
      </div>
    </Modal>
  );
}

// รายการใบรับคืนของบิล (ใน drawer บิล)
export const activeReturns = (sale: any) => (sale?.returns || []).filter((r: any) => !r.voided);

// ยกเลิกใบรับคืน (สิทธิ์ sale.void): ได้เฉพาะใบล่าสุดที่ยังไม่ยกเลิก และกะที่รับคืนยังเปิดอยู่ (ตรวจที่ service)
function voidReturn(api: any, r: any, onDone: () => void) {
  let reason = "";
  Modal.confirm({
    title: tr("ยกเลิกใบรับคืน {0}", r.docNo),
    content: (
      <div>
        <Typography.Paragraph>{tr("เหมือนไม่เคยคืน: ลูกค้าต้องคืนเงิน {0} บาทให้ร้าน, ตัดสต๊อกที่รับคืนกลับ และแต้มกลับเป็นเหมือนเดิม", baht(r.total))}</Typography.Paragraph>
        <Input.TextArea autoFocus placeholder={tr("เหตุผล (ต้องกรอก)")} onChange={(e) => (reason = e.target.value)} />
      </div>
    ),
    okText: tr("ยกเลิกใบรับคืน"),
    okButtonProps: { danger: true },
    onOk: async () => {
      if (!(await run(api.sales.post(`/sale-returns/${r.id}/void`, { reason }), tr("ยกเลิกใบรับคืนแล้ว")))) throw new Error("x");
      onDone();
    },
  });
}

export function ReturnList({ sale, api, canVoid, onChanged }: { sale: any; api?: any; canVoid?: boolean; onChanged?: () => void }) {
  if (!sale?.returns?.length) return <Typography.Text type="secondary">{tr("ยังไม่มีการรับคืน")}</Typography.Text>;
  const act = activeReturns(sale);
  const lastId = act[act.length - 1]?.id;
  return (
    <Table size="small" rowKey="id" pagination={false} dataSource={sale.returns}
      columns={[
        { title: tr("เลขที่"), dataIndex: "docNo", render: (v, r: any) => <><b style={r.voided ? { textDecoration: "line-through" } : undefined}>{v}</b>{r.voided && <div><Tag color="red">{tr("ยกเลิกแล้ว")}</Tag><Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateTime(r.voided.voidedAt)} · {r.voided.voidedBy} — {r.voided.reason}</Typography.Text></div>}</> },
        { title: tr("เวลา"), render: (_, r: any) => `${dateTime(r.createdAt)} · ${r.createdBy}` },
        { title: tr("รายการ"), render: (_, r: any) => r.lines.map((l: any) => <div key={l.id}>{l.name} × {Number(l.qty)} {l.unitName}{!l.restock && <Tag color="orange" style={{ marginLeft: 4 }}>{tr("พักตรวจ")}</Tag>}</div>) },
        { title: tr("เหตุผล"), dataIndex: "reason" },
        { title: tr("คืนเงิน"), align: "right", render: (_, r: any) => <><b>{baht(r.total)}</b>{r.refunds.map((p: any) => <div key={p.id} style={{ fontSize: 12 }}>{p.methodName}{p.ref ? ` (${p.ref})` : ""}</div>)}</> },
        { title: "", render: (_, r: any) => <Space size={4}><Button size="small" icon={<PrinterOutlined />} onClick={() => openReturnPrint(r.id)} />{hadFullInvoice(sale, r) && <Button size="small" onClick={() => openCreditNoteA4(r.id)}>{tr("ใบลดหนี้ A4")}</Button>}{canVoid && api && sale.status === "paid" && r.id === lastId && <Button size="small" danger onClick={() => voidReturn(api, r, () => onChanged?.())}>{tr("ยกเลิก")}</Button>}</Space> },
      ]}
    />
  );
}

// รับคืนจากหน้าขาย: พิมพ์/ยิงเลขที่บิล → เปิดหน้าต่างรับคืน (เครื่องที่รับคืน = เครื่องนี้)
export function ReturnFromPos({ api, setup, open, onClose, onDone }: { api: any; setup: any; open: boolean; onClose: () => void; onDone: (ret: any) => void }) {
  const [docNo, setDocNo] = useState("");
  const [sale, setSale] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<any>(null);
  useEffect(() => { if (open) { setDocNo(""); setSale(null); setErr(null); } }, [open]);
  const find = async () => {
    const no = docNo.trim().toUpperCase();
    if (!no) return;
    setBusy(true); setErr(null);
    try {
      const r = await api.sales.get("/sales", { params: { q: no, take: 20 } });
      const hit = (r.data?.rows || []).find((s: any) => String(s.docNo || "").toUpperCase() === no);
      if (!hit) setErr(tr("ไม่พบบิลเลขที่ {0}", no));
      else if (hit.status !== "paid") setErr(tr("บิล {0} ยกเลิกไปแล้ว — รับคืนไม่ได้", no));
      else {
        const full = (await api.sales.get(`/sales/${hit.id}`)).data;
        if (!hasReturnable(full)) setErr(tr("บิล {0} คืนครบทุกรายการแล้ว", no));
        else setSale(full);
      }
    } catch (e: any) {
      setErr(e?.response?.data?.message || String(e));
    }
    setBusy(false);
  };
  return (
    <>
      <Modal open={open && !sale} onCancel={onClose} title={tr("รับคืนสินค้า")} footer={null} destroyOnClose afterOpenChange={(o) => o && inputRef.current?.focus()}>
        <Typography.Paragraph type="secondary">{tr("พิมพ์หรือยิงเลขที่บิล (ใบเสร็จ) ที่ลูกค้านำมาคืน")}</Typography.Paragraph>
        <Input.Search ref={inputRef} enterButton={tr("ค้นบิล")} loading={busy} value={docNo} onChange={(e) => setDocNo(e.target.value)} onSearch={find} placeholder={tr("เลขที่บิล เช่น TV6912-00001")} />
        {err && <Alert type="error" showIcon message={err} style={{ marginTop: 8 }} />}
      </Modal>
      {sale && <ReturnModal api={api} sale={sale} setup={setup} open={open && !!sale} onClose={onClose} onDone={onDone} />}
    </>
  );
}
