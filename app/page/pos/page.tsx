"use client";
// หน้าขายหน้าร้าน (POS) — service sales; สินค้า/ราคา/ลูกค้าจาก master-data; ชำระแล้วตัดสต๊อกที่ inventory (FEFO ตามค่าตั้ง)
// ปุ่มลัด: F2 ลูกค้า · F3 ค้นสินค้า · F4 พักบิล · F7 แยกจ่าย · F8 เงินสดพอดี · F12 ชำระ · ยิงบาร์โค้ดได้ตลอด · "5*รหัส" = จำนวน 5
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PauseCircleOutlined, PlusOutlined, PrinterOutlined, SettingOutlined, UnorderedListOutlined, UserOutlined, WalletOutlined, WarningOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Badge, Button, Card, Col, Descriptions, Drawer, Empty, Form, Input, InputNumber, List, Modal, Row, Select, Space, Table, Tabs, Tag, Tooltip, Typography, message } from "antd";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { baht, useTerminalId, VAT_MODE } from "@/app/lib/pif/pos";

interface Unit { id: string; name: string; factor: number }
interface Line { key: string; productId: string; name: string; code: string; units: Unit[]; productUnitId: string; qty: number; unitPrice?: number | null; discountPerUnit: number; lotNo?: string | null; expDate?: string | null }
interface Bill { key: string; saleId?: string; heldLabel?: string; customer?: { id: string; code: string; name: string } | null; priceLevel?: string | null; vatMode?: string | null; billDiscount: number; lines: Line[] }

let seq = 0;
const newKey = () => `k${Date.now()}${seq++}`;
const emptyBill = (): Bill => ({ key: newKey(), billDiscount: 0, lines: [] });
const unitsOf = (units: any[]): Unit[] =>
  (units || [])
    .filter((u) => u.status !== "inactive" && u.canSell !== false)
    .map((u) => ({ id: u.id, name: u.label || u.name || u.uom?.nameTh || u.uomName || "", factor: Number(u.factorToBase) }))
    .sort((a, b) => a.factor - b.factor);

export default function PosPage() {
  const api = usePif();
  const { can, username } = usePerms("sales");
  const [terminalId, setTerminalId] = useTerminalId();
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup", { params: { terminalId: terminalId || undefined } }) : null), [api, terminalId]);
  const terminal = setup.data?.terminals.find((t: any) => t.id === terminalId);
  const eff = setup.data?.effective || {};
  const shift = useLoad<any>(() => (api.ready && terminalId ? api.sales.get("/shifts/current", { params: { terminalId } }) : null), [api, terminalId]);
  const levels = useLoad<any>(() => (api.ready ? api.master.get("/ref/price-level") : null), [api]);

  const [bills, setBills] = useState<Bill[]>([emptyBill()]);
  const [active, setActive] = useState(bills[0].key);
  const bill = bills.find((b) => b.key === active) || bills[0];
  const cur = bill.key; // บิลที่แสดงอยู่ (กัน active ไม่ตรงกับบิลใด หลัง hot reload)
  const patch = useCallback((p: Partial<Bill> | ((b: Bill) => Partial<Bill>)) => setBills((all) => all.map((b) => (b.key === cur ? { ...b, ...(typeof p === "function" ? p(b) : p) } : b))), [cur]);

  // ---------- คำนวณราคา/ยอด (หน่วงเล็กน้อยหลังแก้) ----------
  const [quote, setQuote] = useState<any>(null);
  const [quoting, setQuoting] = useState(false);
  const body = useMemo(
    () => ({
      terminalId,
      customerId: bill.customer?.id || null,
      priceLevel: bill.priceLevel || null,
      vatMode: bill.vatMode || null,
      billDiscount: bill.billDiscount || 0,
      lines: bill.lines.map((l) => ({ productUnitId: l.productUnitId, qty: l.qty, unitPrice: l.unitPrice ?? null, discountPerUnit: l.discountPerUnit || 0, lotNo: l.lotNo || null, expDate: l.expDate || null })),
    }),
    [bill, terminalId]
  );
  useEffect(() => {
    if (!api.ready || !terminalId) return;
    let stop = false;
    const t = setTimeout(async () => {
      setQuoting(true);
      const r = await api.sales.post("/sales/quote", body).catch((e) => ({ data: { error: e?.response?.data?.message || e.message } }));
      if (!stop) {
        setQuote(r.data);
        setQuoting(false);
      }
    }, 250);
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [api, body, terminalId]);
  const qLine = (i: number) => (quote?.lines?.length === bill.lines.length ? quote.lines[i] : null);
  const totals = quote?.totals;
  const hasError = !!quote?.error || (quote?.lines || []).some((l: any) => l.errors?.length);

  // ---------- เพิ่มสินค้า ----------
  const searchRef = useRef<any>(null);
  const [term, setTerm] = useState("");
  const [options, setOptions] = useState<any[]>([]);
  const [picking, setPicking] = useState<any>(null); // สินค้าที่ต้องเลือกหน่วย
  const addLine = (p: any, units: Unit[], unitId: string, qty: number, lot?: { lotNo?: string; exp?: string } | null) => {
    if (!units.length) return message.warning(tr("สินค้านี้ไม่มีหน่วยที่เปิดขาย"));
    patch((b) => {
      const same = b.lines.find((l) => l.productUnitId === unitId && (l.lotNo || null) === (lot?.lotNo || null) && l.unitPrice == null && !l.discountPerUnit);
      if (same) return { lines: b.lines.map((l) => (l === same ? { ...l, qty: l.qty + qty } : l)) };
      return { lines: [...b.lines, { key: newKey(), productId: p.id, name: p.nameTh, code: p.code, units, productUnitId: unitId, qty, discountPerUnit: 0, lotNo: lot?.lotNo || null, expDate: lot?.exp || null }] };
    });
  };
  const lookup = async (raw: string) => {
    let text = raw.trim();
    if (!text) return;
    let qty = 1;
    const m = text.match(/^(\d+(?:\.\d+)?)\s*\*\s*(.+)$/);
    if (m) {
      qty = Number(m[1]);
      text = m[2].trim();
    }
    setTerm("");
    setOptions([]);
    // บาร์โค้ด (รวม GS1 ที่มีล็อต/วันหมดอายุ)
    const bc = await api.master.get(`/barcodes/${encodeURIComponent(text)}`).then((r) => r.data).catch(() => null);
    if (bc?.found) {
      const units = unitsOf(bc.product.units);
      return addLine(bc.product, units, units.some((u) => u.id === bc.scannedUnitId) ? bc.scannedUnitId : units[0]?.id, qty, bc.gs1 ? { lotNo: bc.gs1.lot, exp: bc.gs1.exp } : null);
    }
    const r = await run(api.master.get("/products", { params: { q: text, take: 20, status: "active" } }));
    const rows = (r as any)?.rows || [];
    if (!rows.length) return message.warning(tr("ไม่พบสินค้า \"{0}\"", text));
    if (rows.length === 1) {
      const units = unitsOf(rows[0].units);
      return units.length === 1 ? addLine(rows[0], units, units[0].id, qty) : setPicking({ product: rows[0], units, qty });
    }
    setPicking({ list: rows, qty });
  };
  const suggest = useRef<any>(null);
  const onType = (v: string) => {
    setTerm(v);
    clearTimeout(suggest.current);
    const t = v.replace(/^\d+(?:\.\d+)?\s*\*\s*/, "").trim();
    if (t.length < 2 || /^\d{6,}$/.test(t)) return setOptions([]);
    suggest.current = setTimeout(async () => {
      const r = await api.master.get("/products", { params: { q: t, take: 12, status: "active" } }).catch(() => null);
      setOptions(
        (r?.data?.rows || []).map((p: any) => ({
          value: p.id,
          product: p,
          label: (
            <div>
              <b>{p.nameTh}</b> <Typography.Text type="secondary">{p.code}</Typography.Text>
              <div style={{ fontSize: 12, color: "#888" }}>{unitsOf(p.units).map((u) => u.name).join(" · ")}</div>
            </div>
          ),
        }))
      );
    }, 250);
  };
  const pickProduct = (p: any, qty: number) => {
    const units = unitsOf(p.units);
    if (units.length <= 1) {
      addLine(p, units, units[0]?.id, qty);
      setPicking(null);
    } else setPicking({ product: p, units, qty });
  };

  // ---------- ลูกค้า ----------
  const [custOpts, setCustOpts] = useState<any[]>([]);
  const custTimer = useRef<any>(null);
  const custRef = useRef<any>(null);
  const searchCustomer = (q: string) => {
    clearTimeout(custTimer.current);
    if (q.trim().length < 2) return setCustOpts([]);
    custTimer.current = setTimeout(async () => {
      const r = await api.master.get("/customers", { params: { q: q.trim(), take: 15 } }).catch(() => null);
      setCustOpts((r?.data?.rows || []).map((c: any) => ({ value: c.id, label: `${c.code} ${c.displayName}`, c })));
    }, 250);
  };

  // ---------- พักบิล / บิลที่พัก ----------
  const [heldOpen, setHeldOpen] = useState(false);
  const held = useLoad<any[]>(() => (api.ready && terminalId ? api.sales.get("/sales/held", { params: { terminalId } }) : null), [api, terminalId]);
  const resetActive = () => {
    setBills((all) => {
      const rest = all.filter((b) => b.key !== cur);
      const next = rest.length ? rest : [emptyBill()];
      setActive(next[next.length - 1].key);
      return next;
    });
  };
  const holdBill = async () => {
    if (!bill.lines.length) return message.info(tr("บิลว่าง"));
    let label = bill.heldLabel || bill.customer?.name || "";
    Modal.confirm({
      title: tr("พักบิล"),
      content: <Input autoFocus defaultValue={label} placeholder={tr("ชื่อเรียก เช่น ชื่อลูกค้า / โต๊ะ")} onChange={(e) => (label = e.target.value)} />,
      okText: tr("พักบิล"),
      onOk: async () => {
        const r = await run(api.sales.post("/sales/hold", { ...body, saleId: bill.saleId, heldLabel: label || null, customerCode: bill.customer?.code, customerName: bill.customer?.name }), tr("พักบิลแล้ว"));
        if (r) {
          resetActive();
          held.reload();
        }
      },
    });
  };
  const recall = (s: any) => {
    const b: Bill = {
      key: newKey(),
      saleId: s.id,
      heldLabel: s.heldLabel,
      customer: s.customerId ? { id: s.customerId, code: s.customerCode, name: s.customerName } : null,
      priceLevel: s.priceLevel,
      vatMode: s.vatMode,
      billDiscount: Number(s.billDiscount) || 0,
      lines: s.lines.map((l: any) => ({
        key: newKey(), productId: l.productId, name: l.name, code: l.productCode, units: [{ id: l.unitId, name: l.unitName, factor: Number(l.factorToBase) }], productUnitId: l.unitId, qty: Number(l.qty),
        unitPrice: l.priceSource === "MANUAL" ? Number(l.unitPrice) : null, discountPerUnit: Number(l.discountPerUnit) || 0, lotNo: l.lotNo, expDate: l.expDate ? String(l.expDate).slice(0, 10) : null,
      })),
    };
    // โหลดหน่วยทั้งหมดของสินค้ากลับมาให้เปลี่ยนหน่วยได้
    Promise.all(Array.from(new Set(b.lines.map((l) => l.productId))).map((id) => api.master.get(`/products/${id}`).then((r) => r.data).catch(() => null))).then((ps) =>
      setBills((all) => all.map((x) => (x.key === b.key ? { ...x, lines: x.lines.map((l) => { const p = ps.find((y) => y?.id === l.productId); return p ? { ...l, units: unitsOf(p.units) } : l; }) } : x)))
    );
    setBills((all) => [...all.filter((x) => x.lines.length || x.saleId), b]);
    setActive(b.key);
    setHeldOpen(false);
  };
  const dropHeld = async (s: any) => {
    if (await run(api.sales.delete(`/sales/${s.id}`), tr("ลบบิลที่พักแล้ว"))) held.reload();
  };

  // ---------- ชำระ ----------
  const [paying, setPaying] = useState(false);
  const [pays, setPays] = useState<{ method: string; amount: number | null; ref?: string }[]>([]);
  const [seller, setSeller] = useState<string>("");
  const [done, setDone] = useState<any>(null);
  const methods = (setup.data?.paymentMethods || []).filter((m: any) => m.active);
  const methodOf = (code: string) => methods.find((m: any) => m.code === code);
  const openPay = (split = false) => {
    if (!bill.lines.length) return message.info(tr("บิลว่าง"));
    if (hasError) return message.error(tr("มีรายการที่ยังขายไม่ได้ — ดูช่องเตือนสีแดง"));
    if (!totals) return;
    setPays(split ? [{ method: "CASH", amount: null }, { method: "TRANSFER", amount: null }] : [{ method: "CASH", amount: totals.total }]);
    setSeller(username || "");
    setPaying(true);
  };
  const received = pays.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const remain = Math.round(((totals?.total || 0) - received) * 100) / 100;
  const checkout = async () => {
    const r = await run<any>(
      api.sales.post("/sales/checkout", {
        ...body, saleId: bill.saleId, customerCode: bill.customer?.code, customerName: bill.customer?.name, seller: seller || undefined,
        payments: pays.filter((p) => Number(p.amount) > 0).map((p) => ({ method: p.method, amount: Number(p.amount), ref: p.ref || null })),
      })
    );
    if (!r) return;
    setPaying(false);
    resetActive();
    shift.reload();
    held.reload();
    if (eff.receipt_print === "auto") printReceipt(r.id);
    if (eff.receipt_print !== "off") setDone(r);
    else message.success(tr("ชำระแล้ว {0} · ทอน {1}", r.docNo, baht(r.change)));
  };
  const printReceipt = (id: string) => window.open(`/print/pos-receipt/${id}`, "_blank", "width=420,height=700");

  // ---------- กะ ----------
  const [shiftModal, setShiftModal] = useState<null | "open" | "cash" | "close">(null);
  const [form] = Form.useForm();
  const submitShift = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    let r;
    if (shiftModal === "open") r = await run(api.sales.post("/shifts/open", { terminalId, openingCash: v.openingCash || 0, templateId: v.templateId }), tr("เปิดกะแล้ว"));
    if (shiftModal === "cash") r = await run(api.sales.post(`/shifts/${shift.data.shift.id}/cash`, v), tr("บันทึกแล้ว"));
    if (shiftModal === "close") r = await run(api.sales.post(`/shifts/${shift.data.shift.id}/close`, { counted: v.counted || {}, note: v.note }), tr("ปิดกะแล้ว"));
    if (r) {
      setShiftModal(null);
      form.resetFields();
      shift.reload();
    }
  };

  // ---------- ปุ่มลัด ----------
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (paying || shiftModal || picking) return;
      if (e.key === "F2") { e.preventDefault(); custRef.current?.focus(); }
      if (e.key === "F3") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "F4") { e.preventDefault(); holdBill(); }
      if (e.key === "F7") { e.preventDefault(); openPay(true); }
      if (e.key === "F12") { e.preventDefault(); openPay(false); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
  useEffect(() => {
    if (!paying) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "F8") { e.preventDefault(); setPays([{ method: "CASH", amount: totals?.total || 0 }]); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [paying, totals]);

  // ---------- หน้าจอ ----------
  if (setup.data && !terminal)
    return (
      <PageCard title={tr("ขายหน้าร้าน — เลือกเครื่องขาย")}>
        <Typography.Paragraph>{tr("เลือกครั้งเดียวต่อเครื่อง (จำไว้ในเบราว์เซอร์นี้) — เลขที่เอกสารและกะผูกกับเครื่อง")}</Typography.Paragraph>
        <Space wrap>
          {setup.data.terminals.filter((t: any) => t.active).map((t: any) => (
            <Button key={t.id} size="large" onClick={() => setTerminalId(t.id)}>{t.code} — {t.name}</Button>
          ))}
        </Space>
      </PageCard>
    );
  const needShift = eff.require_shift && shift.data === null && !shift.loading;
  const S = shift.data;

  const columns: any[] = [
    { title: "#", width: 36, render: (_: any, __: any, i: number) => i + 1 },
    {
      title: tr("สินค้า"),
      render: (_: any, l: Line, i: number) => {
        const q = qLine(i);
        return (
          <div>
            <b>{l.name}</b> <Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.code}</Typography.Text>
            {l.lotNo && <Tag style={{ marginLeft: 6 }}>{tr("ล็อต")} {l.lotNo}{l.expDate ? ` · ${l.expDate}` : ""}</Tag>}
            <div>
              {(q?.warnings || []).map((w: string) => <Tag key={w} color={w === "ขายต่ำกว่าทุน" ? "orange" : "gold"} icon={<WarningOutlined />}>{tr(w)}</Tag>)}
              {(q?.errors || []).map((w: string) => <Tag key={w} color="red">{w}</Tag>)}
            </div>
          </div>
        );
      },
    },
    {
      title: tr("จำนวน"), width: 100,
      render: (_: any, l: Line) => <InputNumber size="small" min={0.001} value={l.qty} style={{ width: 90 }} onChange={(v) => v && patch((b) => ({ lines: b.lines.map((x) => (x.key === l.key ? { ...x, qty: Number(v) } : x)) }))} />,
    },
    {
      title: tr("หน่วย"), width: 130,
      render: (_: any, l: Line) => (
        <Select size="small" value={l.productUnitId} style={{ width: 120 }} options={l.units.map((u) => ({ value: u.id, label: u.name }))} onChange={(v) => patch((b) => ({ lines: b.lines.map((x) => (x.key === l.key ? { ...x, productUnitId: v, unitPrice: null } : x)) }))} />
      ),
    },
    {
      title: tr("ราคา/หน่วย"), width: 130, align: "right",
      render: (_: any, l: Line, i: number) => {
        const q = qLine(i);
        return (
          <Tooltip title={q?.listPrice != null ? tr("ราคาระบบ {0} ({1})", baht(q.listPrice), q.priceSource || "") : tr("ยังไม่มีราคา — กรอกเอง")}>
            <InputNumber size="small" min={0} step={1} style={{ width: 110, ...(l.unitPrice != null ? { background: "#fffbe6" } : {}) }} value={l.unitPrice ?? q?.unitPrice ?? null} placeholder={tr("ราคา")}
              onChange={(v) => patch((b) => ({ lines: b.lines.map((x) => (x.key === l.key ? { ...x, unitPrice: v === null ? null : Number(v) } : x)) }))} />
          </Tooltip>
        );
      },
    },
    {
      title: tr("ลด/หน่วย"), width: 100, align: "right",
      render: (_: any, l: Line) => <InputNumber size="small" min={0} style={{ width: 90 }} value={l.discountPerUnit || null} onChange={(v) => patch((b) => ({ lines: b.lines.map((x) => (x.key === l.key ? { ...x, discountPerUnit: Number(v) || 0 } : x)) }))} />,
    },
    { title: tr("รวม"), width: 110, align: "right", render: (_: any, __: Line, i: number) => <b>{qLine(i)?.lineTotal != null ? baht(qLine(i).lineTotal) : "-"}</b> },
    { width: 40, render: (_: any, l: Line) => <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => patch((b) => ({ lines: b.lines.filter((x) => x.key !== l.key) }))} /> },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 8 }}>
        <Space wrap style={{ width: "100%", justifyContent: "space-between" }}>
          <Space wrap>
            <b style={{ fontSize: 18 }}>{tr("ขายหน้าร้าน")}</b>
            <Tag color="blue">{terminal?.code} {terminal?.name}</Tag>
            {S ? (
              <>
                <Tag color="green">{tr("กะเปิดโดย {0} · {1}", S.shift.openedBy, dateTime(S.shift.openedAt))}</Tag>
                <Typography.Text type="secondary">{tr("{0} บิล · {1} บาท", S.bills, baht(S.total))}</Typography.Text>
                <Button size="small" onClick={() => setShiftModal("cash")}>{tr("เงินเข้า/ออก")}</Button>
                <Button size="small" onClick={() => { form.resetFields(); setShiftModal("close"); }}>{tr("ปิดกะ")}</Button>
              </>
            ) : (
              <Button size="small" type="primary" onClick={() => { form.resetFields(); setShiftModal("open"); }}>{tr("เปิดกะ")}</Button>
            )}
          </Space>
          <Space wrap>
            <Badge count={held.data?.length || 0}><Button icon={<PauseCircleOutlined />} onClick={() => { held.reload(); setHeldOpen(true); }}>{tr("บิลที่พัก")}</Button></Badge>
            <Link href="/page/pos/sales"><Button icon={<UnorderedListOutlined />}>{tr("บิลขาย / กะ")}</Button></Link>
            {can("pos.settings") && <Link href="/page/pos/settings"><Button icon={<SettingOutlined />}>{tr("ตั้งค่า")}</Button></Link>}
            <Button type="link" size="small" onClick={() => { localStorage.removeItem("pos.terminalId"); location.reload(); }}>{tr("เปลี่ยนเครื่อง")}</Button>
          </Space>
        </Space>
      </Card>
      {needShift && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("เครื่องนี้ยังไม่ได้เปิดกะ — กด \"เปิดกะ\" ก่อนรับชำระ (ตั้งค่าได้: ต้องเปิดกะก่อนขาย)")} />}

      <Row gutter={8}>
        <Col xs={24} lg={17}>
          <Card size="small" styles={{ body: { paddingTop: 0 } }}>
            <Tabs
              type="editable-card"
              activeKey={active}
              onChange={setActive}
              onEdit={(k, action) => {
                if (action === "add") { const b = emptyBill(); setBills((all) => [...all, b]); setActive(b.key); }
                else setBills((all) => { const rest = all.filter((b) => b.key !== k); const next = rest.length ? rest : [emptyBill()]; if (k === active) setActive(next[0].key); return next; });
              }}
              items={bills.map((b, i) => ({ key: b.key, label: b.heldLabel || b.customer?.name || tr("บิล {0}", i + 1) + (b.lines.length ? ` (${b.lines.length})` : ""), closable: bills.length > 1 }))}
            />
            <AutoComplete
              style={{ width: "100%", marginBottom: 8 }}
              value={term}
              options={options}
              filterOption={false}
              onSearch={onType}
              onSelect={(_: any, o: any) => { const m = term.match(/^(\d+(?:\.\d+)?)\s*\*/); setTerm(""); setOptions([]); pickProduct(o.product, m ? Number(m[1]) : 1); }}
            >
              <Input ref={searchRef} size="large" autoFocus allowClear placeholder={tr("ยิงบาร์โค้ด / พิมพ์ชื่อ ชื่อสามัญ รหัส แล้ว Enter — \"5*รหัส\" = 5 ชิ้น (F3)")} onPressEnter={(e) => { if (!options.length) lookup((e.target as HTMLInputElement).value); }} />
            </AutoComplete>
            <Table size="small" rowKey="key" pagination={false} dataSource={bill.lines} columns={columns} locale={{ emptyText: <Empty description={tr("ยังไม่มีรายการ — ยิงบาร์โค้ดหรือค้นชื่อสินค้า")} /> }} scroll={{ y: 460 }} />
          </Card>
        </Col>
        <Col xs={24} lg={7}>
          <Card size="small">
            <Form layout="vertical" size="small">
              <Form.Item label={<span><UserOutlined /> {tr("ลูกค้า (F2)")}</span>} style={{ marginBottom: 8 }}>
                {bill.customer ? (
                  <Space><Tag color="purple">{bill.customer.code} {bill.customer.name}</Tag><Button size="small" type="link" onClick={() => patch({ customer: null })}>{tr("ลูกค้าทั่วไป")}</Button></Space>
                ) : (
                  <AutoComplete style={{ width: "100%" }} filterOption={false} options={custOpts} onSearch={searchCustomer} onSelect={(_: any, o: any) => { patch({ customer: { id: o.c.id, code: o.c.code, name: o.c.displayName } }); setCustOpts([]); }}>
                    <Input ref={custRef} placeholder={tr("ลูกค้าทั่วไป — ค้นชื่อ / เบอร์ / รหัส")} allowClear />
                  </AutoComplete>
                )}
              </Form.Item>
              <Row gutter={6}>
                <Col span={12}>
                  <Form.Item label={tr("ระดับราคา")} style={{ marginBottom: 8 }}>
                    <Select allowClear placeholder={quote?.priceLevel || tr("ตามช่องทาง")} value={bill.priceLevel || undefined} onChange={(v) => patch({ priceLevel: v || null })} options={(levels.data || []).filter((x: any) => x.active !== false).map((x: any) => ({ value: x.code, label: x.name }))} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label={tr("VAT")} style={{ marginBottom: 8 }}>
                    <Select value={bill.vatMode || eff.vat_mode} onChange={(v) => patch({ vatMode: v })} options={Object.entries(VAT_MODE).map(([value, label]) => ({ value, label }))} />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item label={tr("ส่วนลดท้ายบิล (บาท)")} style={{ marginBottom: 8 }}>
                <InputNumber min={0} style={{ width: "100%" }} value={bill.billDiscount || null} onChange={(v) => patch({ billDiscount: Number(v) || 0 })} />
              </Form.Item>
            </Form>
            {quote?.error && <Alert type="error" showIcon message={quote.error} style={{ marginBottom: 8 }} />}
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label={tr("รวมรายการ")}>{baht(totals?.itemsTotal)}</Descriptions.Item>
              {totals?.billDiscount > 0 && <Descriptions.Item label={tr("ส่วนลดท้ายบิล")}>-{baht(totals.billDiscount)}</Descriptions.Item>}
              <Descriptions.Item label={tr("มูลค่าก่อน VAT")}>{baht(totals?.beforeVat)}</Descriptions.Item>
              <Descriptions.Item label={tr("VAT")}>{baht(totals?.vatAmount)}</Descriptions.Item>
              {totals?.exemptAmount > 0 && <Descriptions.Item label={tr("ยกเว้น VAT")}>{baht(totals.exemptAmount)}</Descriptions.Item>}
            </Descriptions>
            <div style={{ textAlign: "right", fontSize: 34, fontWeight: 700, margin: "10px 0", color: "#1677ff" }}>{quoting ? "…" : baht(totals?.total)}</div>
            <Space direction="vertical" style={{ width: "100%" }}>
              <Button type="primary" size="large" block icon={<WalletOutlined />} disabled={!bill.lines.length || hasError || needShift} onClick={() => openPay(false)}>{tr("ชำระเงิน (F12)")}</Button>
              <Space style={{ width: "100%" }}>
                <Button block onClick={() => openPay(true)} disabled={!bill.lines.length || hasError || needShift}>{tr("แยกจ่าย (F7)")}</Button>
                <Button block icon={<PauseCircleOutlined />} onClick={holdBill} disabled={!bill.lines.length}>{tr("พักบิล (F4)")}</Button>
              </Space>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* เลือกสินค้า/หน่วย */}
      <Modal open={!!picking} onCancel={() => setPicking(null)} footer={null} title={picking?.product ? picking.product.nameTh : tr("เลือกสินค้า")} width={640}>
        {picking?.product ? (
          <Space wrap>
            {picking.units.map((u: Unit) => (
              <Button key={u.id} size="large" onClick={() => { addLine(picking.product, picking.units, u.id, picking.qty); setPicking(null); }}>{picking.qty} {u.name}{u.factor > 1 ? ` (×${u.factor})` : ""}</Button>
            ))}
          </Space>
        ) : (
          <List dataSource={picking?.list || []} renderItem={(p: any) => (
            <List.Item actions={[<Button key="a" icon={<PlusOutlined />} onClick={() => pickProduct(p, picking.qty)}>{tr("เลือก")}</Button>]}>
              <List.Item.Meta title={p.nameTh} description={`${p.code} · ${unitsOf(p.units).map((u) => u.name).join(" · ")}`} />
            </List.Item>
          )} />
        )}
      </Modal>

      {/* ชำระเงิน */}
      <Modal open={paying} onCancel={() => setPaying(false)} title={tr("รับชำระ {0} บาท", baht(totals?.total))} width={620} okText={tr("ยืนยันรับชำระ")} onOk={checkout} okButtonProps={{ disabled: remain > 0.004 }}>
        <Space wrap style={{ marginBottom: 8 }}>
          {methods.map((m: any) => (
            <Button key={m.code} onClick={() => setPays((p) => (p.length === 1 && !p[0].ref ? [{ method: m.code, amount: totals?.total }] : [...p, { method: m.code, amount: remain > 0 ? remain : null }]))}>{m.name}</Button>
          ))}
        </Space>
        {pays.map((p, i) => {
          const m = methodOf(p.method);
          return (
            <Row key={i} gutter={6} style={{ marginBottom: 6 }} align="middle">
              <Col span={7}><Select style={{ width: "100%" }} value={p.method} options={methods.map((x: any) => ({ value: x.code, label: x.name }))} onChange={(v) => setPays((all) => all.map((x, j) => (j === i ? { ...x, method: v } : x)))} /></Col>
              <Col span={7}><InputNumber autoFocus={i === 0} min={0} style={{ width: "100%" }} value={p.amount} onChange={(v) => setPays((all) => all.map((x, j) => (j === i ? { ...x, amount: v as number } : x)))} /></Col>
              <Col span={8}>{m?.needsRef || m?.kind !== "cash" ? <Input placeholder={m?.needsRef ? tr("เลขอ้างอิง (ต้องกรอก)") : tr("เลขอ้างอิง")} value={p.ref} status={m?.needsRef && !p.ref ? "warning" : undefined} onChange={(e) => setPays((all) => all.map((x, j) => (j === i ? { ...x, ref: e.target.value } : x)))} /> : (
                <Space size={2}>{[100, 500, 1000].map((v) => <Button key={v} size="small" onClick={() => setPays((all) => all.map((x, j) => (j === i ? { ...x, amount: v } : x)))}>{v}</Button>)}</Space>
              )}</Col>
              <Col span={2}>{pays.length > 1 && <Button type="text" danger icon={<DeleteOutlined />} onClick={() => setPays((all) => all.filter((_, j) => j !== i))} />}</Col>
            </Row>
          );
        })}
        <Descriptions size="small" column={1} bordered style={{ marginTop: 8 }}>
          <Descriptions.Item label={tr("รับมา")}>{baht(received)}</Descriptions.Item>
          <Descriptions.Item label={remain > 0 ? tr("ขาดอีก") : tr("เงินทอน")}><b style={{ fontSize: 22, color: remain > 0 ? "#cf1322" : "#389e0d" }}>{baht(Math.abs(remain))}</b></Descriptions.Item>
        </Descriptions>
        <Form.Item label={tr("พนักงานขาย")} style={{ marginTop: 8, marginBottom: 0 }}>
          <Input value={seller} onChange={(e) => setSeller(e.target.value)} />
        </Form.Item>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("F8 = เงินสดพอดียอด · รับเกินยอดได้เฉพาะเงินสด (ทอน)")}</Typography.Text>
      </Modal>

      {/* หลังชำระ */}
      <Modal open={!!done} onCancel={() => setDone(null)} title={tr("ชำระแล้ว")} footer={[
        <Button key="p" type="primary" icon={<PrinterOutlined />} onClick={() => { printReceipt(done.id); setDone(null); searchRef.current?.focus(); }}>{tr("พิมพ์ใบเสร็จ")}</Button>,
        <Button key="c" onClick={() => { setDone(null); searchRef.current?.focus(); }}>{tr("ไม่พิมพ์")}</Button>,
      ]}>
        {done && (
          <Descriptions column={1} size="small">
            <Descriptions.Item label={tr("เลขที่")}><b>{done.docNo}</b></Descriptions.Item>
            <Descriptions.Item label={tr("ยอด")}>{baht(done.total)}</Descriptions.Item>
            <Descriptions.Item label={tr("เงินทอน")}><b style={{ fontSize: 28, color: "#389e0d" }}>{baht(done.change)}</b></Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* บิลที่พัก */}
      <Drawer open={heldOpen} onClose={() => setHeldOpen(false)} title={tr("บิลที่พักไว้ (เครื่องนี้)")} width={460}>
        <List dataSource={held.data || []} loading={held.loading} renderItem={(s: any) => (
          <List.Item actions={[<Button key="r" type="primary" size="small" onClick={() => recall(s)}>{tr("เรียกคืน")}</Button>, <Button key="d" size="small" danger onClick={() => dropHeld(s)}>{tr("ลบ")}</Button>]}>
            <List.Item.Meta title={`${s.heldLabel || s.customerName || tr("ไม่มีชื่อ")} · ${baht(s.total)}`} description={`${dateTime(s.createdAt)} · ${s.createdBy} · ${tr("{0} รายการ", s.lines.length)}`} />
          </List.Item>
        )} />
      </Drawer>

      {/* กะ */}
      <Modal open={!!shiftModal} onCancel={() => setShiftModal(null)} onOk={submitShift} title={shiftModal === "open" ? tr("เปิดกะ — {0}", terminal?.code) : shiftModal === "cash" ? tr("นำเงินเข้า/ออกจากลิ้นชัก") : tr("ปิดกะ")}>
        <Form form={form} layout="vertical">
          {shiftModal === "open" && (
            <>
              {eff.shift_mode === "template" && (
                <Form.Item name="templateId" label={tr("ช่วงกะ")} rules={[{ required: true }]}>
                  <Select options={(setup.data?.shiftTemplates || []).filter((t: any) => t.active).map((t: any) => ({ value: t.id, label: `${t.name} ${t.startTime}–${t.endTime}` }))} />
                </Form.Item>
              )}
              <Form.Item name="openingCash" label={tr("เงินทอนตั้งต้นในลิ้นชัก")}><InputNumber min={0} style={{ width: "100%" }} autoFocus /></Form.Item>
            </>
          )}
          {shiftModal === "cash" && (
            <>
              <Form.Item name="kind" label={tr("ประเภท")} rules={[{ required: true }]} initialValue="out">
                <Select options={[{ value: "in", label: tr("นำเงินเข้า (เติมเงินทอน)") }, { value: "out", label: tr("นำเงินออก (เข้าตู้เซฟ/จ่ายค่าใช้จ่าย)") }]} />
              </Form.Item>
              <Form.Item name="amount" label={tr("จำนวนเงิน")} rules={[{ required: true }]}><InputNumber min={0.01} style={{ width: "100%" }} /></Form.Item>
              <Form.Item name="reason" label={tr("เหตุผล")} rules={[{ required: true }]}><Input /></Form.Item>
            </>
          )}
          {shiftModal === "close" && S && (
            <>
              <Descriptions size="small" column={1} bordered style={{ marginBottom: 12 }}>
                <Descriptions.Item label={tr("บิล")}>{S.bills} ({tr("ยกเลิก {0}", S.voided)})</Descriptions.Item>
                <Descriptions.Item label={tr("ยอดขาย")}>{baht(S.total)}</Descriptions.Item>
                <Descriptions.Item label={tr("เงินสดที่ควรมี")}>{baht(S.cash.expected)} <Typography.Text type="secondary">({tr("ตั้งต้น {0} + ขาย {1} + เข้า {2} − ออก {3}", baht(S.cash.opening), baht(S.cash.sales), baht(S.cash.in), baht(S.cash.out))})</Typography.Text></Descriptions.Item>
              </Descriptions>
              <Form.Item name={["counted", "CASH"]} label={tr("เงินสดที่นับได้")} rules={[{ required: !!eff.shift_cash_count }]}><InputNumber min={0} style={{ width: "100%" }} autoFocus /></Form.Item>
              {Object.entries(S.byMethod).filter(([k]) => k !== "CASH").map(([k, v]: any) => (
                <Form.Item key={k} name={["counted", k]} label={tr("{0} (ระบบ {1}) — ว่าง = ตรงกับระบบ", v.name, baht(v.amount))}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
              ))}
              <Form.Item name="note" label={tr("หมายเหตุ")}><Input /></Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </div>
  );
}
