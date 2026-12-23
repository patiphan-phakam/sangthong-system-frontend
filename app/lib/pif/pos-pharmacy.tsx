"use client";
// ร้านยา (service sales): ชุดยา, ข้อมูลยาควบคุมตอนขาย, ฉลากยา (แบบตั้งได้ + พิมพ์ผ่านเบราว์เซอร์), จอลูกค้า, หน้าตั้งค่าที่เกี่ยวข้อง
import { tr } from "@/app/lib/pif/i18n";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Card, Col, Empty, Form, Input, InputNumber, List, Modal, Row, Select, Space, Switch, Table, Tag, Typography } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { run, useLoad } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { baht } from "@/app/lib/pif/pos";

export const NEED_LABEL: Record<string, string> = { off: tr("ไม่ถาม"), ask: tr("ถาม (ว่างได้)"), required: tr("บังคับ") };
export const LEGAL_CLASS_TAG: Record<string, string> = { DANGEROUS: "orange", SPECIAL_CONTROLLED: "red", PSYCHOTROPIC: "magenta", NARCOTIC: "volcano" };

// ---------- ข้อมูลยาควบคุมตอนชำระ (กรอกครั้งเดียวต่อบิล) ----------
const CTL_FIELDS = [
  { key: "pharmacist", label: tr("เภสัชกรผู้จ่าย") },
  { key: "buyerName", label: tr("ชื่อผู้ซื้อ") },
  { key: "buyerIdNo", label: tr("เลขบัตรประชาชนผู้ซื้อ") },
  { key: "reason", label: tr("เหตุผล/อาการ") },
];
export function ControlForm({ control, lines, value, onChange }: { control: any; lines: any[]; value: any; onChange: (v: any) => void }) {
  if (!control) return null;
  const names = control.lines.map((i: number) => lines[i]?.name).filter(Boolean);
  return (
    <Card size="small" style={{ marginBottom: 8, borderColor: "#ff4d4f" }} title={<span style={{ color: "#cf1322" }}>{tr("ยาควบคุม ({0} รายการ)", names.length)}</span>}>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{names.join(", ")}</Typography.Text>
      <Row gutter={6} style={{ marginTop: 6 }}>
        {CTL_FIELDS.filter((f) => control.fields[f.key] !== "off").map((f) => {
          const req = control.fields[f.key] === "required";
          return (
            <Col span={12} key={f.key} style={{ marginBottom: 6 }}>
              <Input addonBefore={<span>{req && <span style={{ color: "#cf1322" }}>* </span>}{tr(f.label)}</span>} value={value?.[f.key] || ""} status={req && !value?.[f.key] ? "error" : undefined}
                inputMode={f.key === "buyerIdNo" ? "numeric" : undefined} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })} />
            </Col>
          );
        })}
      </Row>
    </Card>
  );
}
export const controlMissing = (control: any, value: any) => !!control && CTL_FIELDS.some((f) => control.fields[f.key] === "required" && !String(value?.[f.key] || "").trim());

// ---------- ชุดยา: เลือกใส่บิล ----------
export function DrugSetPicker({ api, open, terminalId, onClose, onPick }: { api: any; open: boolean; terminalId: string | null; onClose: () => void; onPick: (set: any) => void }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<any>(null);
  useEffect(() => {
    if (!open) return;
    let stop = false;
    const t = setTimeout(async () => {
      setLoading(true);
      // บาร์โค้ด/รหัสตรงตัว → หาชุดที่มียานั้นด้วย
      const [byText, byCode] = await Promise.all([
        api.sales.get("/drug-sets", { params: { q: q.trim() || undefined } }).then((r: any) => r.data).catch(() => []),
        q.trim().length >= 6 ? api.master.get(`/barcodes/${encodeURIComponent(q.trim())}`).then((r: any) => (r.data?.product?.id ? api.sales.get("/drug-sets", { params: { productId: r.data.product.id } }).then((x: any) => x.data) : [])).catch(() => []) : Promise.resolve([]),
      ]);
      const list = [...byText, ...byCode.filter((x: any) => !byText.some((y: any) => y.id === x.id))];
      if (stop) return;
      setRows(list);
      setLoading(false);
      // ราคารวมตามราคาขายตอนนี้ (9 ชุดแรก)
      const tt: Record<string, number> = {};
      await Promise.all(list.slice(0, 9).map((s: any) => api.sales.post("/sales/quote", { terminalId, lines: s.items.map((i: any) => ({ productUnitId: i.productUnitId, qty: Number(i.qty) })) }).then((r: any) => (tt[s.id] = r.data.totals.total)).catch(() => null)));
      if (!stop) setTotals(tt);
    }, 250);
    return () => { stop = true; clearTimeout(t); };
  }, [api, open, q, terminalId]);
  useEffect(() => { if (open) { setQ(""); setTimeout(() => inputRef.current?.focus(), 50); } }, [open]);
  const onKey = (e: React.KeyboardEvent) => {
    const d = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2];
    if (d && rows[Number(d) - 1] && (e.altKey || !q || (e.target as HTMLElement).tagName !== "INPUT")) { e.preventDefault(); onPick(rows[Number(d) - 1]); }
    if (e.key === "Enter" && rows.length === 1) { e.preventDefault(); onPick(rows[0]); }
  };
  return (
    <Modal open={open} onCancel={onClose} footer={<Typography.Text type="secondary">{tr("พิมพ์ชื่อชุด/อาการ/ชื่อยา หรือยิงบาร์โค้ด · Alt+เลข 1–9 เลือก (ช่องค้นว่าง กดเลขได้เลย) · Enter เมื่อเหลือชุดเดียว")}</Typography.Text>} title={tr("ชุดยา")} width={720}>
      <div onKeyDown={onKey}>
        <Input ref={inputRef} allowClear value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("ค้นชุดยา")} style={{ marginBottom: 8 }} />
        <List loading={loading} dataSource={rows} locale={{ emptyText: <Empty description={tr("ไม่พบชุดยา — สร้างที่ ตั้งค่าหน้าร้าน > ชุดยา")} /> }} renderItem={(s: any, i: number) => (
          <List.Item style={{ cursor: "pointer" }} onClick={() => onPick(s)} actions={[<b key="t">{totals[s.id] !== undefined ? baht(totals[s.id]) : ""}</b>]}>
            <List.Item.Meta title={<span>{i < 9 && <Tag>{i + 1}</Tag>}{s.name} {s.groupName && <Tag color="blue">{s.groupName}</Tag>}</span>}
              description={s.items.map((x: any) => `${x.name} ×${Number(x.qty)} ${x.unitName}`).join(" · ")} />
          </List.Item>
        )} />
      </div>
    </Modal>
  );
}

// ---------- ฉลากยา ----------
export const LABEL_FIELDS: Record<string, string> = {
  shop: tr("ชื่อร้าน"), customer: tr("ชื่อลูกค้า"), name: "ชื่อยา", strength: tr("ตัวยา/ความแรง"), qty: tr("จำนวน"), usage: tr("วิธีใช้"), indication: tr("สรรพคุณ"),
  caution: tr("ข้อควรระวัง"), storage: tr("การเก็บรักษา"), lot: tr("ล็อต/หมดอายุ"), date: tr("วันที่จ่าย"), docNo: tr("เลขที่บิล"),
};
export interface LabelPayload { shop: string; customerName?: string | null; docNo?: string | null; date?: string | null; items: any[] }
const fmtDate = (v: any) => (v ? new Date(v).toLocaleDateString("th-TH", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "");
function fieldText(key: string, p: LabelPayload, it: any): string {
  switch (key) {
    case "shop": return p.shop || "";
    case "customer": return p.customerName ? tr("ชื่อ {0}", p.customerName) : "";
    case "name": return it.name || "";
    case "strength": return it.strength || "";
    case "qty": return it.qty ? `${tr("จำนวน")} ${Number(it.qty)} ${it.unitName || ""}` : "";
    case "usage": return it.usage || "";
    case "indication": return it.indication ? `${tr("สรรพคุณ")}: ${it.indication}` : "";
    case "caution": return it.caution ? `⚠ ${it.caution}` : "";
    case "storage": return it.storage || "";
    case "lot": return [it.lotNo && `Lot ${it.lotNo}`, it.expDate && `EXP ${fmtDate(it.expDate)}`].filter(Boolean).join(" ");
    case "date": return fmtDate(p.date || new Date());
    case "docNo": return p.docNo || "";
  }
  return "";
}
export function LabelView({ tpl, payload, item, outline }: { tpl: any; payload: LabelPayload; item: any; outline?: boolean }) {
  return (
    <div className="pos-label" style={{ width: `${Number(tpl.widthMm)}mm`, height: `${Number(tpl.heightMm)}mm`, padding: "1.5mm 2mm", boxSizing: "border-box", overflow: "hidden", fontFamily: "sans-serif", lineHeight: 1.2, background: "#fff", color: "#000", border: outline ? "1px dashed #bbb" : undefined, pageBreakAfter: "always" }}>
      {(tpl.fields || []).filter((f: any) => f.show).map((f: any) => {
        const t = fieldText(f.key, payload, item);
        return t ? <div key={f.key} style={{ fontSize: `${f.size}pt`, fontWeight: f.bold ? 700 : 400, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{t}</div> : null;
      })}
    </div>
  );
}
export function openLabels(payload: LabelPayload | { saleId: string }) {
  sessionStorage.setItem("pos.labels", JSON.stringify(payload));
  window.open("/print/pos-labels", "_blank", "width=480,height=640");
}

// ---------- จอลูกค้า (หน้าต่างที่ 2, BroadcastChannel ต่อเครื่อง) ----------
export const displayChannel = (terminalId: string | null) => `pos-display-${terminalId || "x"}`;
export function useCustomerDisplay(terminalId: string | null) {
  const ch = useMemo(() => (typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel(displayChannel(terminalId)) : null), [terminalId]);
  const last = useRef<any>(null);
  useEffect(() => {
    // จอลูกค้าเพิ่งเปิด (ส่ง hello) → ส่งสถานะล่าสุดให้ทันที
    if (ch) ch.onmessage = (e) => { if (e.data?.hello && last.current) ch.postMessage(last.current); };
    return () => ch?.close();
  }, [ch]);
  return {
    post: (msg: any) => { last.current = msg; ch?.postMessage(msg); },
    open: () => window.open(`/print/pos-display?t=${encodeURIComponent(terminalId || "")}`, "pos-display", "width=1024,height=768"),
  };
}

// ---------- ตั้งค่า: กฎยาควบคุม ----------
export function ControlRulesSettings({ api, canEdit }: { api: any; canEdit: boolean }) {
  const d = useLoad<any>(() => (api.ready ? api.sales.get("/control-rules") : null), [api]);
  const classes = useLoad<any>(() => (api.ready ? api.master.get("/ref/legal-class") : null), [api]);
  const [rules, setRules] = useState<any>(null);
  useEffect(() => { if (d.data) setRules(d.data.rules); }, [d.data]);
  if (!d.data || !rules) return <Card loading />;
  const list = (Array.isArray(classes.data) ? classes.data : classes.data?.rows || []);
  const set = (cls: string, f: string, v: string) => setRules((r: any) => ({ ...r, [cls]: { buyerName: "off", buyerIdNo: "off", pharmacist: "off", reason: "off", ...(r[cls] || {}), [f]: v } }));
  const save = async () => { if (await run(api.sales.put("/control-rules", { rules }), tr("บันทึกแล้ว"))) d.reload(); };
  return (
    <div>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ตั้งต่อประเภทยาตามกฎหมาย (จากข้อมูลยาในสินค้า) — ตอนชำระบิลที่มียาประเภทนี้ หน้าขายจะถามช่องที่ตั้งไว้ กรอกครั้งเดียวต่อบิล · ข้อมูลเก็บไว้ทำบัญชี ขย. (แก้/ลบไม่ได้)")} />
      <Table size="small" rowKey="code" pagination={false} dataSource={list}
        columns={[
          { title: tr("ประเภทยา"), render: (_, c: any) => <span>{c.nameTh || c.name} <Typography.Text type="secondary">({c.code})</Typography.Text></span> },
          ...d.data.fields.map((f: any) => ({
            title: tr(f.label), width: 150,
            render: (_: any, c: any) => <Select size="small" style={{ width: 130 }} disabled={!canEdit} value={rules[c.code]?.[f.key] || "off"} onChange={(v) => set(c.code, f.key, v)} options={Object.entries(NEED_LABEL).map(([value, label]) => ({ value, label: tr(label) }))} />,
          })),
        ]} />
      <Space style={{ marginTop: 12 }}>
        {canEdit && <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>}
        {d.data.updatedAt && <Typography.Text type="secondary">{tr("แก้ล่าสุด {0} โดย {1}", dateTime(d.data.updatedAt), d.data.updatedBy)}</Typography.Text>}
      </Space>
    </div>
  );
}

// ---------- ตั้งค่า: แบบฉลาก ----------
const SAMPLE: LabelPayload = { shop: tr("ร้านยาตัวอย่าง"), customerName: tr("คุณสมชาย"), docNo: "TV6912-00001", date: new Date().toISOString(), items: [{ name: "พาราเซตามอล 500 มก.", strength: "Paracetamol 500 mg", qty: 10, unitName: tr("เม็ด"), usage: tr("รับประทานครั้งละ 1–2 เม็ด ทุก 4–6 ชั่วโมง เวลาปวดหรือมีไข้"), indication: tr("บรรเทาปวด ลดไข้"), caution: tr("ไม่ควรใช้เกินวันละ 8 เม็ด"), storage: tr("เก็บที่อุณหภูมิต่ำกว่า 30°C"), lotNo: "A123", expDate: "2028-01-31" }] };
export function LabelSettings({ api, canEdit }: { api: any; canEdit: boolean }) {
  const t = useLoad<any[]>(() => (api.ready ? api.sales.get("/label-templates", { params: { all: 1 } }) : null), [api]);
  const [edit, setEdit] = useState<any>(null);
  const blank = () => ({ name: "", widthMm: 70, heightMm: 50, isDefault: false, active: true, fields: Object.keys(LABEL_FIELDS).map((key) => ({ key, show: ["shop", "customer", "name", "qty", "usage", "caution", "date"].includes(key), size: key === "name" || key === "usage" ? 11 : 8, bold: key === "name" || key === "usage" })) });
  const openEdit = (x: any) => {
    const fields = [...(x.fields || [])];
    for (const key of Object.keys(LABEL_FIELDS)) if (!fields.some((f: any) => f.key === key)) fields.push({ key, show: false, size: 8, bold: false });
    setEdit({ ...x, widthMm: Number(x.widthMm), heightMm: Number(x.heightMm), fields });
  };
  const move = (i: number, d: number) => setEdit((e: any) => { const f = [...e.fields]; const j = i + d; if (j < 0 || j >= f.length) return e; [f[i], f[j]] = [f[j], f[i]]; return { ...e, fields: f }; });
  const setF = (i: number, p: any) => setEdit((e: any) => ({ ...e, fields: e.fields.map((f: any, j: number) => (j === i ? { ...f, ...p } : f)) }));
  const save = async () => {
    const b = { name: edit.name, widthMm: edit.widthMm, heightMm: edit.heightMm, fields: edit.fields, isDefault: edit.isDefault, active: edit.active };
    const r = edit.id ? await run(api.sales.patch(`/label-templates/${edit.id}`, b), tr("บันทึกแล้ว")) : await run(api.sales.post("/label-templates", b), tr("เพิ่มแล้ว"));
    if (r) { setEdit(null); t.reload(); }
  };
  return (
    <div>
      <Space style={{ marginBottom: 12 }}>{canEdit && <Button icon={<PlusOutlined />} onClick={() => setEdit(blank())}>{tr("เพิ่มแบบฉลาก")}</Button>}</Space>
      <Table size="small" rowKey="id" loading={t.loading} pagination={false} dataSource={t.data || []}
        columns={[
          { title: tr("ชื่อ"), dataIndex: "name", render: (v, x: any) => <span>{v} {x.isDefault && <Tag color="green">{tr("ค่าเริ่ม")}</Tag>} {!x.active && <Tag>{tr("ปิด")}</Tag>}</span> },
          { title: tr("ขนาด (มม.)"), render: (_, x: any) => `${Number(x.widthMm)} × ${Number(x.heightMm)}` },
          { title: tr("ช่องที่แสดง"), render: (_, x: any) => x.fields.filter((f: any) => f.show).map((f: any) => tr(LABEL_FIELDS[f.key])).join(" · ") },
          { title: "", width: 80, render: (_, x: any) => canEdit && <Button size="small" onClick={() => openEdit(x)}>{tr("แก้")}</Button> },
        ]} />
      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={save} width={900} title={edit?.id ? tr("แก้แบบฉลาก") : tr("เพิ่มแบบฉลาก")}>
        {edit && (
          <Row gutter={16}>
            <Col span={14}>
              <Space wrap style={{ marginBottom: 8 }}>
                <Input style={{ width: 220 }} placeholder={tr("ชื่อแบบ เช่น สติกเกอร์ 70×50")} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                <InputNumber addonBefore={tr("กว้าง")} addonAfter={tr("มม.")} min={15} max={300} style={{ width: 160 }} value={edit.widthMm} onChange={(v) => setEdit({ ...edit, widthMm: v })} />
                <InputNumber addonBefore={tr("สูง")} addonAfter={tr("มม.")} min={15} max={300} style={{ width: 160 }} value={edit.heightMm} onChange={(v) => setEdit({ ...edit, heightMm: v })} />
                <span>{tr("ค่าเริ่ม")} <Switch checked={edit.isDefault} onChange={(v) => setEdit({ ...edit, isDefault: v })} /></span>
                <span>{tr("เปิดใช้")} <Switch checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} /></span>
              </Space>
              <Table size="small" rowKey="key" pagination={false} dataSource={edit.fields}
                columns={[
                  { title: tr("แสดง"), width: 60, render: (_, f: any, i) => <Switch size="small" checked={f.show} onChange={(v) => setF(i, { show: v })} /> },
                  { title: tr("ช่อง"), render: (_, f: any) => tr(LABEL_FIELDS[f.key]) },
                  { title: tr("ขนาด (pt)"), width: 90, render: (_, f: any, i) => <InputNumber size="small" min={5} max={30} value={f.size} onChange={(v) => setF(i, { size: v })} /> },
                  { title: tr("ตัวหนา"), width: 70, render: (_, f: any, i) => <Switch size="small" checked={f.bold} onChange={(v) => setF(i, { bold: v })} /> },
                  { title: tr("ลำดับ"), width: 80, render: (_, __, i) => <Space size={2}><Button size="small" icon={<ArrowUpOutlined />} onClick={() => move(i, -1)} /><Button size="small" icon={<ArrowDownOutlined />} onClick={() => move(i, 1)} /></Space> },
                ]} />
            </Col>
            <Col span={10}>
              <Typography.Text type="secondary">{tr("ตัวอย่าง (ขนาดจริงโดยประมาณ)")}</Typography.Text>
              <div style={{ background: "#f5f5f5", padding: 12, marginTop: 6, overflow: "auto" }}><LabelView tpl={edit} payload={SAMPLE} item={SAMPLE.items[0]} outline /></div>
              <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{tr("พิมพ์ผ่านเบราว์เซอร์: ตั้งขนาดกระดาษของเครื่องพิมพ์สติกเกอร์ให้ตรงกับขนาดนี้ และปิดขอบกระดาษ (margins: none)")}</Typography.Paragraph>
            </Col>
          </Row>
        )}
      </Modal>
    </div>
  );
}

// ---------- ตั้งค่า: ชุดยา ----------
export function DrugSetSettings({ api, canEdit }: { api: any; canEdit: boolean }) {
  const sets = useLoad<any[]>(() => (api.ready ? api.sales.get("/drug-sets", { params: { all: 1 } }) : null), [api]);
  const [edit, setEdit] = useState<any>(null);
  const [opts, setOpts] = useState<any[]>([]);
  const timer = useRef<any>(null);
  const search = (q: string) => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) return setOpts([]);
    timer.current = setTimeout(async () => {
      const r = await api.master.get("/products", { params: { q: q.trim(), take: 15 } }).catch(() => null);
      setOpts((r?.data?.rows || r?.data || []).flatMap((p: any) => (p.units || []).filter((u: any) => u.status !== "inactive").map((u: any) => ({ value: u.id, label: `${p.code} ${p.nameTh} — ${u.label || u.name || u.uom?.nameTh}`, p, u }))));
    }, 250);
  };
  const add = (o: any) => setEdit((e: any) => ({ ...e, items: [...e.items, { productUnitId: o.u.id, name: o.p.nameTh, productCode: o.p.code, unitName: o.u.label || o.u.name || o.u.uom?.nameTh, qty: 1, labelUsage: "" }] }));
  const setItem = (i: number, p: any) => setEdit((e: any) => ({ ...e, items: e.items.map((x: any, j: number) => (j === i ? { ...x, ...p } : x)) }));
  const save = async () => {
    const b = { name: edit.name, groupName: edit.groupName || null, note: edit.note || null, sortOrder: edit.sortOrder || 0, active: edit.active, items: edit.items.map((x: any) => ({ productUnitId: x.productUnitId, qty: x.qty, labelUsage: x.labelUsage || null })) };
    const r = edit.id ? await run(api.sales.put(`/drug-sets/${edit.id}`, b), tr("บันทึกแล้ว")) : await run(api.sales.post("/drug-sets", b), tr("เพิ่มแล้ว"));
    if (r) { setEdit(null); sets.reload(); }
  };
  return (
    <div>
      <Space style={{ marginBottom: 12 }}>{canEdit && <Button icon={<PlusOutlined />} onClick={() => setEdit({ name: "", groupName: "", active: true, items: [] })}>{tr("เพิ่มชุดยา")}</Button>}</Space>
      <Table size="small" rowKey="id" loading={sets.loading} dataSource={sets.data || []} pagination={{ pageSize: 20 }}
        columns={[
          { title: tr("กลุ่มอาการ"), dataIndex: "groupName", width: 160 },
          { title: tr("ชื่อชุด"), dataIndex: "name", render: (v, s: any) => <span>{v} {!s.active && <Tag>{tr("ปิด")}</Tag>}</span> },
          { title: tr("รายการ"), render: (_, s: any) => s.items.map((x: any) => `${x.name} ×${Number(x.qty)} ${x.unitName}`).join(" · ") },
          { title: tr("แก้โดย"), render: (_, s: any) => `${s.updatedBy} · ${dateTime(s.updatedAt)}`, width: 200 },
          { title: "", width: 80, render: (_, s: any) => canEdit && <Button size="small" onClick={() => setEdit({ ...s, items: s.items.map((x: any) => ({ ...x, qty: Number(x.qty) })) })}>{tr("แก้")}</Button> },
        ]} />
      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={save} width={820} title={edit?.id ? tr("แก้ชุดยา") : tr("เพิ่มชุดยา")}>
        {edit && (
          <>
            <Row gutter={8} style={{ marginBottom: 8 }}>
              <Col span={10}><Input placeholder={tr("ชื่อชุด เช่น เด็กไข้-อ้วก")} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Col>
              <Col span={8}><Input placeholder={tr("กลุ่มอาการ เช่น ไข้หวัด")} value={edit.groupName || ""} onChange={(e) => setEdit({ ...edit, groupName: e.target.value })} /></Col>
              <Col span={6}><span>{tr("เปิดใช้")} <Switch checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} /></span></Col>
            </Row>
            <AutoComplete style={{ width: "100%", marginBottom: 8 }} options={opts} onSearch={search} onSelect={(_: any, o: any) => add(o)} value="" placeholder={tr("ค้นสินค้าเพื่อเพิ่มเข้าชุด (เลือกหน่วย)")} />
            <Table size="small" rowKey={(x: any) => x.productUnitId + x.name} pagination={false} dataSource={edit.items}
              columns={[
                { title: tr("สินค้า"), render: (_, x: any) => <span>{x.name} <Typography.Text type="secondary">{x.productCode}</Typography.Text></span> },
                { title: tr("จำนวน"), width: 90, render: (_, x: any, i) => <InputNumber size="small" min={0.001} value={x.qty} onChange={(v) => setItem(i, { qty: v })} /> },
                { title: tr("หน่วย"), dataIndex: "unitName", width: 80 },
                { title: tr("วิธีใช้ (ว่าง = ตามข้อมูลยา)"), render: (_, x: any, i) => <Input size="small" value={x.labelUsage || ""} onChange={(e) => setItem(i, { labelUsage: e.target.value })} /> },
                { title: "", width: 40, render: (_, __, i) => <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => setEdit((e: any) => ({ ...e, items: e.items.filter((_: any, j: number) => j !== i) }))} /> },
              ]} />
          </>
        )}
      </Modal>
    </div>
  );
}
