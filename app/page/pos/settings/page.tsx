"use client";
// ตั้งค่าหน้าร้าน (สิทธิ์ pos.settings): รูปแบบเลขที่เอกสาร (เลือกเองได้ + ดูตัวอย่าง), ค่าตั้งสาขา/เครื่อง, เครื่องขาย, ช่องทางชำระ, ช่วงกะ, หัวใบกำกับภาษี
// ทุกการแก้บันทึกลงประวัติ (แท็บ "ประวัติ")
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Col, Descriptions, Form, Grid, Input, InputNumber, Modal, Row, Select, Space, Switch, Table, Tabs, Tag, Typography, message } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { LoadState, NoAccess } from "@/app/lib/pif/load-state";
import { UI } from "@/config/theme";
import { DOC_TOKEN_HELP, PAY_KIND, SEQ_RESET, SEQ_SCOPE } from "@/app/lib/pif/pos";
import { KeymapEditor, KeymapSheet, useKeymap } from "@/app/lib/pif/pos-keys";
import { PRINT_ORDER_LABEL, PrintOrder, usePrintOrder } from "@/app/lib/pif/print-order";
import { ConsentSettings, LoyaltySettings } from "@/app/lib/pif/pos-member";
import { ControlRulesSettings, DrugSetSettings, LabelSettings } from "@/app/lib/pif/pos-pharmacy";

const PRESETS = [
  { label: "TV6912-00001", pattern: "TV{BB}{MM}-{SEQ:5}", scope: "branch", reset: "month" },
  { label: "TV20261209-0001", pattern: "TV{YYYY}{MM}{DD}-{SEQ:4}", scope: "branch", reset: "day" },
  { label: "HQ-P01-2569-000001", pattern: "{BRANCH}-{TERMINAL}-{BBBB}-{SEQ:6}", scope: "terminal", reset: "year" },
  { label: "INV-0000001", pattern: "INV-{SEQ:7}", scope: "branch", reset: "never" },
];

function SeriesEditor({ api, setup, docType, onSaved }: any) {
  const branch = setup.branches[0];
  const cur = setup.docSeries.find((s: any) => s.docType === docType && s.active && s.branchId === branch.id);
  const [v, setV] = useState<any>({ pattern: cur?.pattern || "", scope: cur?.scope || "branch", reset: cur?.reset || "month", startAt: 1 });
  const [pv, setPv] = useState<any>(null);
  useEffect(() => {
    const t = setTimeout(() => api.sales.post("/doc-series/preview", v).then((r: any) => setPv(r.data)).catch(() => setPv(null)), 200);
    return () => clearTimeout(t);
  }, [api, v]);
  const changed = !cur || cur.pattern !== v.pattern || cur.scope !== v.scope || cur.reset !== v.reset;
  const save = () =>
    Modal.confirm({
      title: tr("เปลี่ยนรูปแบบเลขที่ {0}", setup.docTypes[docType]),
      content: tr("เลขที่ออกไปแล้วไม่เปลี่ยน · เอกสารถัดไปใช้รูปแบบใหม่ ({0}) · ถ้าชนกับเลขที่เคยออก ระบบข้ามให้เอง ไม่ออกซ้ำ", pv?.examples?.[0] || ""),
      onOk: async () => { if (await run(api.sales.post("/doc-series", { branchId: branch.id, docType, ...v }), tr("บันทึกรูปแบบแล้ว"))) onSaved(); },
    });
  return (
    <Card size="small" title={setup.docTypes[docType]} style={{ marginBottom: 12 }} extra={cur && <Typography.Text type="secondary">{tr("ใช้อยู่: {0} · ตั้งโดย {1} {2}", cur.pattern, cur.createdBy, dateTime(cur.createdAt))}</Typography.Text>}>
      <Space wrap style={{ marginBottom: 8 }}>
        <Typography.Text type="secondary">{tr("แบบสำเร็จรูป:")}</Typography.Text>
        {PRESETS.map((p) => <Button key={p.pattern} size="small" onClick={() => setV({ ...v, ...p, pattern: docType === "VOID_NOTE" ? p.pattern.replace(/^TV|^INV/, "CN") : p.pattern })}>{docType === "VOID_NOTE" ? p.label.replace(/^TV|^INV/, "CN") : p.label}</Button>)}
      </Space>
      <Row gutter={8}>
        <Col xs={24} md={10}>
          <Form.Item label={tr("รูปแบบ")} style={{ marginBottom: 8 }}>
            <Input value={v.pattern} onChange={(e) => setV({ ...v, pattern: e.target.value })} style={{ fontFamily: "monospace" }} status={pv?.errors?.length ? "error" : undefined} />
          </Form.Item>
          <Space wrap size={4}>
            {DOC_TOKEN_HELP.map(([t, h]) => <Tag key={t} style={{ cursor: "pointer", fontFamily: "monospace" }} title={h} onClick={() => setV({ ...v, pattern: v.pattern + t })}>{t} <span style={{ fontFamily: "inherit", color: UI.textSecondary }}>{h}</span></Tag>)}
          </Space>
        </Col>
        <Col xs={12} md={4}>
          <Form.Item label={tr("เลขรัน")} style={{ marginBottom: 8 }}><Select value={v.scope} onChange={(scope) => setV({ ...v, scope })} options={Object.entries(SEQ_SCOPE).map(([value, label]) => ({ value, label }))} /></Form.Item>
        </Col>
        <Col xs={12} md={4}>
          <Form.Item label={tr("รีเซ็ต")} style={{ marginBottom: 8 }}><Select value={v.reset} onChange={(reset) => setV({ ...v, reset })} options={Object.entries(SEQ_RESET).map(([value, label]) => ({ value, label }))} /></Form.Item>
        </Col>
        <Col xs={12} md={3}>
          <Form.Item label={tr("เริ่มที่")} style={{ marginBottom: 8 }}><InputNumber min={1} value={v.startAt} onChange={(startAt) => setV({ ...v, startAt: startAt || 1 })} style={{ width: "100%" }} /></Form.Item>
        </Col>
        <Col xs={12} md={3} style={{ paddingTop: 30 }}>
          <Button type="primary" disabled={!changed || !!pv?.errors?.length} onClick={save}>{tr("บันทึก")}</Button>
        </Col>
      </Row>
      {pv?.errors?.length ? (
        <Alert type="error" showIcon message={pv.errors.join(" · ")} />
      ) : pv ? (
        <Alert type="info" showIcon message={<span>{tr("ตัวอย่าง:")} <b style={{ fontFamily: "monospace" }}>{pv.examples.join(", ")}</b>{pv.afterReset && <> · {tr("หลังรีเซ็ต:")} <b style={{ fontFamily: "monospace" }}>{pv.afterReset}</b></>}</span>} />
      ) : null}
    </Card>
  );
}


// ประเภทการขาย (SRC-0121): รายการตั้งที่สาขา · เครื่องเลือกประเภทในแท็บ "เครื่องขาย" — ค่าของประเภททับค่าสาขา, ค่าที่ตั้งเฉพาะเครื่องทับอีกชั้น
function SaleTypesEditor({ open, value, deliveryMethods, onCancel, onSave }: { open: boolean; value: any[]; deliveryMethods: string[]; onCancel: () => void; onSave: (v: any[]) => void }) {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { if (open) setRows((value || []).map((x: any, i: number) => ({ ...x, _k: i }))); }, [open, value]);
  const set = (k: number, p: any) => setRows((r) => r.map((x) => (x._k === k ? { ...x, ...p } : x)));
  return (
    <Modal open={open} width={980} title={tr("ประเภทการขาย")} onCancel={onCancel} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")}
      onOk={() => onSave(rows.map(({ _k, ...x }) => ({ ...x, code: String(x.code || "").trim().toUpperCase(), name: String(x.name || "").trim(), priceLevel: x.priceLevel || "", deliveryMethod: x.deliveryMethod || "" })))}>
      <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>{tr("แต่ละเครื่องขายเลือกประเภทได้ที่แท็บ \"เครื่องขาย\" · ค่าที่ตั้งเฉพาะเครื่องในแท็บค่าตั้งยังทับค่าของประเภท · ระดับราคา/การจัดส่ง ว่าง = ตามค่าสาขา")}</Typography.Paragraph>
      <Table size="small" rowKey="_k" pagination={false} dataSource={rows}
        footer={() => <Button icon={<PlusOutlined />} onClick={() => setRows((r) => [...r, { _k: Date.now(), code: "", name: "", requireShift: true, docKind: "pos", priceLevel: "", deliveryMethod: "" }])} disabled={rows.length >= 20}>{tr("เพิ่มประเภท")}</Button>}
        columns={[
          { title: tr("รหัส"), width: 130, render: (_: any, x: any) => <Input size="small" value={x.code} maxLength={20} onChange={(e) => set(x._k, { code: e.target.value.toUpperCase() })} placeholder="RETAIL" /> },
          { title: tr("ชื่อ"), render: (_: any, x: any) => <Input size="small" value={x.name} maxLength={40} onChange={(e) => set(x._k, { name: e.target.value })} /> },
          { title: tr("ต้องเปิดกะ"), width: 90, render: (_: any, x: any) => <Switch size="small" checked={!!x.requireShift} onChange={(v) => set(x._k, { requireShift: v })} /> },
          { title: tr("เอกสารเริ่มต้น"), width: 170, render: (_: any, x: any) => <Select size="small" style={{ width: 160 }} value={x.docKind} onChange={(v) => set(x._k, { docKind: v })} options={[{ value: "pos", label: tr("ใบเสร็จ / รับเงิน") }, { value: "delivery", label: tr("ใบส่งสินค้า (ตั้งหนี้)") }]} /> },
          { title: tr("ระดับราคาเริ่ม"), width: 120, render: (_: any, x: any) => <Input size="small" value={x.priceLevel} maxLength={20} onChange={(e) => set(x._k, { priceLevel: e.target.value })} placeholder={tr("ตามสาขา")} /> },
          { title: tr("การจัดส่งเริ่ม"), width: 160, render: (_: any, x: any) => <Select size="small" allowClear style={{ width: 150 }} value={x.deliveryMethod || undefined} placeholder={tr("ตามสาขา")} onChange={(v) => set(x._k, { deliveryMethod: v || "" })} options={deliveryMethods.map((d) => ({ value: d, label: d }))} /> },
          { width: 40, render: (_: any, x: any) => <Button size="small" type="text" danger icon={<DeleteOutlined />} disabled={rows.length <= 1} onClick={() => setRows((r) => r.filter((y) => y._k !== x._k))} /> },
        ]} />
    </Modal>
  );
}

function SettingValue({ def, value, onChange, disabled }: any) {
  if (def.type === "bool") return <Switch checked={!!value} onChange={onChange} disabled={disabled} />;
  if (def.type === "enum") return <Select style={{ width: 260 }} value={value} onChange={onChange} disabled={disabled} options={def.options.map((o: any) => ({ ...o, label: tr(o.label) }))} />;
  if (def.type === "saletypes") return <Typography.Text>{(Array.isArray(value) ? value : []).map((x: any) => x.name).join(" · ")}</Typography.Text>;
  if (def.type === "list") return <Select mode="tags" style={{ minWidth: 320, maxWidth: 560 }} value={Array.isArray(value) ? value : []} onChange={(v: string[]) => v.length && onChange(v)} disabled={disabled} tokenSeparators={[","]} placeholder={tr("พิมพ์แล้ว Enter เพื่อเพิ่ม")} />;
  return <Input style={{ width: 200 }} defaultValue={value} disabled={disabled} onBlur={(e) => e.target.value !== value && onChange(e.target.value)} />;
}

export default function PosSettingsPage() {
  const api = usePif();
  const { can, loaded, username } = usePerms("sales");
  const setup = useLoad<any>(() => (api.ready ? api.sales.get("/setup") : null), [api]);
  const audit = useLoad<any>(() => (api.ready ? api.sales.get("/audit", { params: { take: 200 } }) : null), [api]);
  const [termScope, setTermScope] = useState<string | null>(null);
  const [typesOpen, setTypesOpen] = useState(false);
  const [edit, setEdit] = useState<null | { kind: string; row?: any }>(null);
  const [form] = Form.useForm();
  const methods = useMemo(() => (setup.data?.paymentMethods || []).filter((m: any) => m.active), [setup.data]);
  const km = useKeymap(methods, username);
  const [editKeys, setEditKeys] = useState(false);
  const po = usePrintOrder(api);
  const screens = Grid.useBreakpoint();
  const reload = () => { setup.reload(); audit.reload(); };
  if (loaded && !can("pos.settings")) return <PageCard title={tr("ตั้งค่าหน้าร้าน")}><NoAccess what={tr("ตั้งค่าหน้าร้าน")} perm="pos.settings" /></PageCard>;
  const S = setup.data;
  // เดิมขึ้น "กำลังโหลด…" ค้างตลอดถ้าโหลดไม่สำเร็จ → Skeleton / บอกสาเหตุ + ลองใหม่
  if (!S) return <PageCard title={tr("ตั้งค่าหน้าร้าน")}><LoadState load={setup} rows={8}>{() => null}</LoadState></PageCard>;
  const branch = S.branches[0];
  const val = (scopeType: string, scopeId: string, key: string) => S.settings.find((x: any) => x.scopeType === scopeType && x.scopeId === scopeId && x.key === key);
  const putSetting = async (scopeType: string, scopeId: string, key: string, value: any) => { if (await run(api.sales.put("/settings", { scopeType, scopeId, key, value }), tr("บันทึกแล้ว"))) reload(); };
  const saleTypes: any[] = (() => { const b = val("branch", branch.id, "sale_types"); const v = b ? b.value : S.settingDefs.sale_types?.default; return Array.isArray(v) ? v : []; })();
  const branchDelivery: string[] = (() => { const b = val("branch", branch.id, "delivery_methods"); const v = b ? b.value : S.settingDefs.delivery_methods?.default; return Array.isArray(v) ? v : []; })();

  const openEdit = (kind: string, row?: any) => { form.resetFields(); form.setFieldsValue(row || {}); setEdit({ kind, row }); };
  const saveEdit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !edit) return;
    const { kind, row } = edit;
    const path = { terminal: "/terminals", method: "/payment-methods", template: "/shift-templates", branch: "/branches" }[kind]!;
    const r = row ? await run(api.sales.patch(`${path}/${row.id}`, v), tr("บันทึกแล้ว")) : await run(api.sales.post(path, { branchId: branch.id, ...v }), tr("เพิ่มแล้ว"));
    if (r) { setEdit(null); reload(); }
  };
  const toggle = async (path: string, row: any) => { if (await run(api.sales.patch(`${path}/${row.id}`, { active: !row.active }), row.active ? tr("ปิดใช้งาน {0} แล้ว", row.name) : tr("เปิดใช้งาน {0} แล้ว", row.name))) reload(); };
  const EDIT_TITLE: Record<string, [string, string]> = {
    terminal: [tr("เพิ่มเครื่องขาย"), tr("แก้ไขเครื่องขาย")],
    method: [tr("เพิ่มช่องทางชำระ"), tr("แก้ไขช่องทางชำระ")],
    template: [tr("เพิ่มช่วงกะ"), tr("แก้ไขช่วงกะ")],
    branch: [tr("เพิ่มสาขา"), tr("แก้ไขหัวใบเสร็จ / สาขา")],
  };

  return (
    <div>
      <PageCard title={tr("ตั้งค่าหน้าร้าน")} extra={<Link href="/page/pos"><Button>{tr("กลับหน้าขาย")}</Button></Link>}>
        {/* 14 หัวข้อ: จอใหญ่เป็นรายการแนวตั้งด้านซ้าย (อ่านครบในตาเดียว) · มือถือเป็นแท็บเลื่อนด้านบน */}
        <Tabs tabPosition={screens.md ? "left" : "top"} items={[
          {
            key: "doc", label: tr("เลขที่เอกสาร"),
            children: <>
              <Typography.Paragraph type="secondary">{tr("ตั้งรูปแบบเลขที่ได้เอง: ข้อความคงที่ (A-Z 0-9 - _ / . #) ผสม token — ระบบไม่ยอมรูปแบบที่ทำให้เลขชนกัน (เช่น รีเซ็ตรายเดือนแต่ไม่มีเดือน, แยกรันต่อเครื่องแต่ไม่มีรหัสเครื่อง) · เลขออกตอนชำระสำเร็จเท่านั้น ไม่ข้าม ไม่ซ้ำ")}</Typography.Paragraph>
              {Object.keys(S.docTypes).map((t) => <SeriesEditor key={t + (S.docSeries.find((s: any) => s.docType === t && s.active)?.id || "")} api={api} setup={S} docType={t} onSaved={reload} />)}
              <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={{ pageSize: 10 }} dataSource={S.docSeries} title={() => tr("ประวัติรูปแบบ")}
                columns={[
                  { title: tr("เอกสาร"), dataIndex: "docType", render: (v) => S.docTypes[v] },
                  { title: tr("รูปแบบ"), dataIndex: "pattern", render: (v) => <code>{v}</code> },
                  { title: tr("เลขรัน"), dataIndex: "scope", render: (v) => SEQ_SCOPE[v] },
                  { title: tr("รีเซ็ต"), dataIndex: "reset", render: (v) => SEQ_RESET[v] },
                  { title: tr("ตั้งโดย"), render: (_, s: any) => `${s.createdBy} · ${dateTime(s.createdAt)}` },
                  { title: "", dataIndex: "active", render: (v) => (v ? <Tag color="green">{tr("ใช้อยู่")}</Tag> : null) },
                ]} />
            </>,
          },
          {
            key: "settings", label: tr("ค่าตั้ง"),
            children: <>
              <Space style={{ marginBottom: 8 }}>
                <Typography.Text>{tr("ตั้งให้:")}</Typography.Text>
                <Select style={{ width: 260 }} value={termScope || ""} onChange={(v) => setTermScope(v || null)} options={[{ value: "", label: tr("ทั้งสาขา {0} (ค่าเริ่ม)", branch.name) }, ...S.terminals.map((t: any) => ({ value: t.id, label: tr("เฉพาะเครื่อง {0} {1}", t.code, t.name) }))]} />
              </Space>
              <Table scroll={{ x: "max-content" }} size="small" rowKey="key" pagination={false} dataSource={Object.entries(S.settingDefs).map(([key, def]: any) => ({ key, def }))}
                columns={[
                  { title: tr("ค่าตั้ง"), render: (_, r: any) => tr(r.def.label) },
                  {
                    title: termScope ? tr("ค่าของเครื่องนี้") : tr("ค่าของสาขา"),
                    render: (_, r: any) => {
                      const b = val("branch", branch.id, r.key);
                      const bv = b ? b.value : r.def.default;
                      if (r.def.type === "saletypes") return <Space><SettingValue def={r.def} value={bv} />{!termScope ? <Button size="small" onClick={() => setTypesOpen(true)}>{tr("แก้ไข")}</Button> : <Typography.Text type="secondary">{tr("(ตั้งที่สาขา)")}</Typography.Text>}</Space>;
                      if (r.key === "sale_type") {
                        const t0 = termScope ? val("terminal", termScope, r.key) : null;
                        const cur = t0 ? t0.value : bv;
                        const sel = <Select style={{ width: 260 }} value={cur} onChange={(x) => putSetting(termScope ? "terminal" : "branch", termScope || branch.id, r.key, x)} options={saleTypes.map((x: any) => ({ value: x.code, label: `${x.name} (${x.code})` }))} />;
                        return termScope ? <Space>{sel}{t0 ? <Button size="small" type="link" onClick={() => putSetting("terminal", termScope, r.key, null)}>{tr("ใช้ค่าของสาขา")}</Button> : <Typography.Text type="secondary">{tr("(ตามสาขา)")}</Typography.Text>}</Space> : sel;
                      }
                      if (!termScope) return <SettingValue def={r.def} value={bv} onChange={(x: any) => putSetting("branch", branch.id, r.key, x)} />;
                      const t = val("terminal", termScope, r.key);
                      return (
                        <Space>
                          <SettingValue def={r.def} value={t ? t.value : bv} onChange={(x: any) => putSetting("terminal", termScope, r.key, x)} />
                          {t ? <Button size="small" type="link" onClick={() => putSetting("terminal", termScope, r.key, null)}>{tr("ใช้ค่าของสาขา")}</Button> : <Typography.Text type="secondary">{tr("(ตามสาขา)")}</Typography.Text>}
                        </Space>
                      );
                    },
                  },
                ]} />
            </>,
          },
          {
            key: "terminals", label: tr("เครื่องขาย"),
            children: <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={S.terminals} title={() => <Button icon={<PlusOutlined />} onClick={() => openEdit("terminal")}>{tr("เพิ่มเครื่อง")}</Button>}
              columns={[
                { title: tr("รหัส"), dataIndex: "code" }, { title: tr("ชื่อ"), dataIndex: "name" },
                {
                  title: tr("ประเภทการขาย"),
                  render: (_, t: any) => {
                    const own = val("terminal", t.id, "sale_type");
                    const code = own ? own.value : (val("branch", branch.id, "sale_type")?.value ?? S.settingDefs.sale_type?.default);
                    const st = saleTypes.find((x: any) => x.code === code);
                    return (
                      <Space>
                        <Select size="small" style={{ width: 200 }} value={code} onChange={(x) => putSetting("terminal", t.id, "sale_type", x)} options={saleTypes.map((x: any) => ({ value: x.code, label: x.name }))} />
                        {st ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>{st.requireShift ? tr("มีกะ") : tr("ไม่มีกะ")} · {st.docKind === "delivery" ? tr("ใบส่งสินค้า") : tr("ใบเสร็จ")}</Typography.Text> : <Typography.Text type="warning" style={{ fontSize: 12 }}>{tr("ไม่พบประเภทนี้ — ใช้ค่าสาขา")}</Typography.Text>}
                      </Space>
                    );
                  },
                },
                { title: tr("ใช้งาน"), render: (_, t: any) => <Switch checked={t.active} onChange={() => toggle("/terminals", t)} /> },
                { render: (_, t: any) => <Button size="small" onClick={() => openEdit("terminal", t)}>{tr("แก้ไข")}</Button> },
              ]} />,
          },
          {
            key: "methods", label: tr("ช่องทางชำระ"),
            children: <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={S.paymentMethods} title={() => <Button icon={<PlusOutlined />} onClick={() => openEdit("method")}>{tr("เพิ่มช่องทาง")}</Button>}
              columns={[
                { title: tr("รหัส"), dataIndex: "code" }, { title: tr("ชื่อ"), dataIndex: "name" }, { title: tr("ประเภท"), dataIndex: "kind", render: (v) => PAY_KIND[v] },
                { title: tr("ต้องมีเลขอ้างอิง"), dataIndex: "needsRef", render: (v) => (v ? tr("ต้องกรอก") : "-") }, { title: tr("ลำดับ"), dataIndex: "sortOrder" },
                { title: tr("ใช้งาน"), render: (_, m: any) => <Switch checked={m.active} onChange={() => toggle("/payment-methods", m)} /> },
                { render: (_, m: any) => <Button size="small" onClick={() => openEdit("method", m)}>{tr("แก้ไข")}</Button> },
              ]} />,
          },
          {
            key: "shifts", label: tr("ช่วงกะ"),
            children: <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={S.shiftTemplates} title={() => <Space><Button icon={<PlusOutlined />} onClick={() => openEdit("template")}>{tr("เพิ่มช่วงกะ")}</Button><Typography.Text type="secondary">{tr("ใช้เมื่อค่าตั้ง \"รูปแบบกะ\" = ตามช่วงเวลา")}</Typography.Text></Space>}
              columns={[
                { title: tr("ชื่อ"), dataIndex: "name" }, { title: tr("เริ่ม"), dataIndex: "startTime" }, { title: tr("ถึง"), dataIndex: "endTime" }, { title: tr("ลำดับ"), dataIndex: "sortOrder" },
                { title: tr("ใช้งาน"), render: (_, t: any) => <Switch checked={t.active} onChange={() => toggle("/shift-templates", t)} /> },
                { render: (_, t: any) => <Button size="small" onClick={() => openEdit("template", t)}>{tr("แก้ไข")}</Button> },
              ]} />,
          },
          {
            key: "branch", label: tr("หัวใบเสร็จ / สาขา"),
            children: <Descriptions size="small" column={1} bordered extra={<Button onClick={() => openEdit("branch", branch)}>{tr("แก้ไข")}</Button>}>
              <Descriptions.Item label={tr("ชื่อร้าน/สาขา")}>{branch.name}</Descriptions.Item>
              <Descriptions.Item label={tr("ชื่อผู้ประกอบการ (ใบกำกับภาษี)")}>{branch.legalName || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("เลขประจำตัวผู้เสียภาษี")}>{branch.taxId || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("สาขาที่")}>{branch.branchNo || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("ที่อยู่")}>{branch.address || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("โทร")}>{branch.phone || "-"}</Descriptions.Item>
            </Descriptions>,
          },
          {
            key: "print", label: tr("การพิมพ์ของฉัน"),
            children: (
              <div>
                <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ลำดับรายการตอนพิมพ์ใบเสร็จ / ใบกำกับภาษี / ใบส่งสินค้า — ตั้งรายคน (ของคุณ {0}) · เปลี่ยนได้ที่หน้าพิมพ์ด้วย", username || "")} />
                <Space>
                  <span>{tr("เรียงรายการ")}</span>
                  <Select style={{ width: 220 }} value={po.order} onChange={(v: PrintOrder) => { po.change(v); message.success(tr("บันทึกแล้ว")); }} options={(Object.keys(PRINT_ORDER_LABEL) as PrintOrder[]).map((k) => ({ value: k, label: PRINT_ORDER_LABEL[k] }))} />
                  {po.order === "shelf" && <Tag>{tr("ค่าเริ่ม")}</Tag>}
                </Space>
              </div>
            ),
          },
          {
            key: "keys", label: tr("ปุ่มลัด"),
            children: (
              <div>
                <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ค่าเริ่มของร้าน — ใช้กับทุกคนที่ยังไม่ได้ตั้งเอง (แต่ละคนตั้งของตัวเองได้ที่หน้าขาย ปุ่ม \"ปุ่มลัด\")")} />
                <Space style={{ marginBottom: 12 }}>
                  <Button type="primary" onClick={() => setEditKeys(true)}>{tr("ตั้งปุ่มลัดค่าเริ่มของร้าน")}</Button>
                  {km.store && <Tag color="gold">{tr("แก้จากค่าของระบบ {0} คำสั่ง", Object.keys(km.store).length)}</Tag>}
                </Space>
                <Card size="small"><KeymapSheet km={{ ...km, map: km.storeMap }} /></Card>
                <KeymapEditor open={editKeys} onClose={() => setEditKeys(false)} mode="store" km={km} />
              </div>
            ),
          },
          {
            key: "drugsets", label: tr("ชุดยา"),
            children: <DrugSetSettings api={api} canEdit={can("drugset.manage")} />,
          },
          {
            key: "labels", label: tr("ฉลากยา"),
            children: <LabelSettings api={api} canEdit={can("pos.settings")} />,
          },
          {
            key: "control", label: tr("ยาควบคุม"),
            children: <ControlRulesSettings api={api} canEdit={can("pos.settings")} />,
          },
          {
            key: "loyalty", label: tr("แต้มสะสม"),
            children: <LoyaltySettings api={api} canEdit={can("pos.settings")} />,
          },
          {
            key: "consent", label: tr("ความยินยอมข้อมูลสุขภาพ"),
            children: <ConsentSettings api={api} canEdit={can("pos.settings")} />,
          },
          {
            key: "audit", label: tr("ประวัติ"),
            children: <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={audit.loading} dataSource={audit.data?.rows || []} pagination={{ pageSize: 30 }}
              columns={[
                { title: tr("เวลา"), dataIndex: "at", render: dateTime, width: 140 },
                { title: tr("ใคร"), dataIndex: "actor", width: 100 },
                { title: tr("ทำอะไร"), dataIndex: "action", width: 170 },
                { title: tr("เรื่อง"), render: (_, r: any) => `${r.entity} ${r.entityRef}` },
                { title: tr("รายละเอียด"), dataIndex: "detail", render: (d) => <Typography.Text style={{ fontSize: 12 }} ellipsis={{ tooltip: JSON.stringify(d) }}>{d ? JSON.stringify(d) : ""}</Typography.Text> },
              ]} />,
          },
        ]} />
        <SaleTypesEditor open={typesOpen} value={saleTypes} deliveryMethods={branchDelivery} onCancel={() => setTypesOpen(false)}
          onSave={async (v) => { if (await run(api.sales.put("/settings", { scopeType: "branch", scopeId: branch.id, key: "sale_types", value: v }), tr("บันทึกแล้ว"))) { setTypesOpen(false); reload(); } }} />
      </PageCard>

      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={saveEdit} okText={tr("บันทึก")} title={edit ? EDIT_TITLE[edit.kind]?.[edit.row ? 1 : 0] : ""}>
        <Form form={form} layout="vertical">
          {edit?.kind === "terminal" && <>
            {!edit.row && <Form.Item name="code" label={tr("รหัสเครื่อง (ใช้ใน {TERMINAL})")} rules={[{ required: true, pattern: /^[A-Za-z0-9]{1,10}$/ }]}><Input /></Form.Item>}
            <Form.Item name="name" label={tr("ชื่อ")} rules={[{ required: true }]}><Input /></Form.Item>
          </>}
          {edit?.kind === "method" && <>
            {!edit.row && <Form.Item name="code" label={tr("รหัส")} rules={[{ required: true, pattern: /^[A-Za-z][A-Za-z0-9_]{1,19}$/ }]}><Input /></Form.Item>}
            <Form.Item name="name" label={tr("ชื่อที่แสดง")} rules={[{ required: true }]}><Input /></Form.Item>
            {!edit.row && <Form.Item name="kind" label={tr("ประเภท")} rules={[{ required: true }]}><Select options={Object.entries(PAY_KIND).map(([value, label]) => ({ value, label }))} /></Form.Item>}
            <Form.Item name="needsRef" label={tr("ต้องกรอกเลขอ้างอิง (สลิป / approval code)")} valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="sortOrder" label={tr("ลำดับ")}><InputNumber /></Form.Item>
          </>}
          {edit?.kind === "template" && <>
            <Form.Item name="name" label={tr("ชื่อกะ")} rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="startTime" label={tr("เริ่ม (HH:MM)")} rules={[{ required: true, pattern: /^([01]\d|2[0-3]):[0-5]\d$/ }]}><Input /></Form.Item>
            <Form.Item name="endTime" label={tr("ถึง (HH:MM) — ข้ามเที่ยงคืนได้")} rules={[{ required: true, pattern: /^([01]\d|2[0-3]):[0-5]\d$/ }]}><Input /></Form.Item>
            <Form.Item name="sortOrder" label={tr("ลำดับ")}><InputNumber /></Form.Item>
          </>}
          {edit?.kind === "branch" && <>
            <Form.Item name="name" label={tr("ชื่อร้าน/สาขา")} rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="legalName" label={tr("ชื่อผู้ประกอบการ (ใบกำกับภาษี)")}><Input /></Form.Item>
            <Form.Item name="taxId" label={tr("เลขประจำตัวผู้เสียภาษี 13 หลัก")} rules={[{ pattern: /^\d{13}$/ }]}><Input /></Form.Item>
            <Form.Item name="branchNo" label={tr("สาขาที่ (00000 = สำนักงานใหญ่)")} rules={[{ pattern: /^\d{5}$/ }]}><Input /></Form.Item>
            <Form.Item name="address" label={tr("ที่อยู่")}><Input.TextArea rows={2} /></Form.Item>
            <Form.Item name="phone" label={tr("โทร")}><Input /></Form.Item>
          </>}
        </Form>
      </Modal>
    </div>
  );
}
