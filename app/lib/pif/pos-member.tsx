"use client";
// สมาชิกหน้าร้าน (service sales): สมัคร/เพิ่มลูกค้า (ชื่อ + เบอร์ บังคับ, ที่อยู่/เลขภาษี/อีเมล/LINE ไม่บังคับ), ข้อมูลสุขภาพ (แพ้ยา/โรคประจำตัว — เปิดดูลง log), แต้ม, ตั้งค่าโปรแกรม/กฎแต้ม
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, MedicineBoxOutlined, PlusOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Card, Checkbox, Col, Descriptions, Drawer, Empty, Form, Input, InputNumber, List, Modal, Radio, Row, Select, Space, Switch, Table, Tag, Typography, message } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";

export const pts = (n: unknown) => Number(n || 0).toLocaleString("th-TH", { maximumFractionDigits: 2 });

// ---------- สมัครสมาชิก / เพิ่มลูกค้า ----------
// บังคับแค่ชื่อ + เบอร์ (Enter บันทึกได้เลย) — ข้อมูลอื่นไม่บังคับ: ประเภท, เลขภาษี/สาขา (ใช้ออกใบกำกับเต็มรูป), ผู้ติดต่อ, อีเมล, LINE, ที่อยู่, หมายเหตุ
export function MemberSignup({ api, open, onClose, onDone, initial }: { api: any; open: boolean; onClose: () => void; onDone: (c: any) => void; initial?: string }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const kind = Form.useWatch("kind", form);
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    // คำที่พิมพ์ค้างในช่องลูกค้า: ตัวเลข = เบอร์, อื่น ๆ = ชื่อ
    const t = (initial || "").trim();
    if (t) form.setFieldsValue(/^[\d\s+-]+$/.test(t) ? { phone: t } : { name: t });
  }, [open, initial, form]);
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const addr = v.address || {};
    const body = { ...v, address: Object.values(addr).some((x) => String(x ?? "").trim()) ? addr : undefined };
    setBusy(true);
    const r = await run<any>(api.sales.post("/members", body));
    setBusy(false);
    if (!r) return;
    if (r.created) message.success(tr("เพิ่มลูกค้าแล้ว {0}", r.customer.code));
    else message.warning(tr("เบอร์หรือเลขภาษีนี้เป็นลูกค้าอยู่แล้ว: {0} {1} — เลือกให้แล้ว", r.customer.code, r.customer.displayName));
    onDone(r.customer);
  };
  const half = { xs: 24, sm: 12 };
  return (
    <Modal open={open} onCancel={onClose} onOk={submit} confirmLoading={busy} okText={tr("บันทึก")} title={tr("เพิ่มลูกค้า / สมัครสมาชิก")} destroyOnClose width={720}
      afterOpenChange={(o) => o && setTimeout(() => (document.querySelector(".pos-member-form input#name, .pos-member-form input") as HTMLInputElement | null)?.focus(), 0)}>
      <Form form={form} layout="vertical" className="pos-member-form" initialValues={{ kind: "person" }}
        onKeyDown={(e) => { if (e.key === "Enter" && !(e.target as HTMLElement).closest("textarea")) { e.preventDefault(); submit(); } }}>
        <Row gutter={12}>
          <Col {...half}><Form.Item name="name" label={kind === "org" ? tr("ชื่อร้าน / บริษัท") : tr("ชื่อ")} rules={[{ required: true, message: tr("กรอกชื่อ") }]}><Input maxLength={250} /></Form.Item></Col>
          <Col {...half}><Form.Item name="phone" label={tr("เบอร์โทร")} rules={[{ required: true, message: tr("กรอกเบอร์โทร") }, { pattern: /^[\d\s+-]{9,16}$/, message: tr("เบอร์โทร 9–10 หลัก") }]}><Input inputMode="tel" /></Form.Item></Col>
          <Col {...half}><Form.Item name="kind" label={tr("ประเภท")}><Radio.Group optionType="button" options={[{ value: "person", label: tr("บุคคล") }, { value: "org", label: tr("ร้าน / บริษัท") }]} /></Form.Item></Col>
          <Col {...half}><Form.Item name="contactName" label={tr("ชื่อผู้ติดต่อ")} tooltip={tr("ว่าง = ใช้ชื่อลูกค้า")}><Input maxLength={150} /></Form.Item></Col>
          <Col xs={16} sm={8}><Form.Item name="taxId" label={tr("เลขประจำตัวผู้เสียภาษี")} rules={[{ pattern: /^\d{13}$/, message: tr("ตัวเลข 13 หลัก") }]}><Input inputMode="numeric" maxLength={13} /></Form.Item></Col>
          <Col xs={8} sm={4}><Form.Item name="branchNo" label={tr("สาขา")} tooltip={tr("00000 = สำนักงานใหญ่")} rules={[{ pattern: /^\d{5}$/, message: tr("5 หลัก") }]}><Input inputMode="numeric" maxLength={5} placeholder="00000" /></Form.Item></Col>
          <Col xs={12} sm={6}><Form.Item name="email" label={tr("อีเมล")} rules={[{ type: "email", message: tr("อีเมลไม่ถูกต้อง") }]}><Input maxLength={150} /></Form.Item></Col>
          <Col xs={12} sm={6}><Form.Item name="lineId" label="LINE ID"><Input maxLength={80} /></Form.Item></Col>
        </Row>
        <Typography.Text strong>{tr("ที่อยู่")}</Typography.Text>
        <Row gutter={12} style={{ marginTop: 8 }}>
          <Col span={24}><Form.Item name={["address", "line1"]} label={tr("บ้านเลขที่ / หมู่ / ถนน")}><Input maxLength={250} /></Form.Item></Col>
          <Col {...half}><Form.Item name={["address", "subdistrict"]} label={tr("ตำบล / แขวง")}><Input maxLength={80} /></Form.Item></Col>
          <Col {...half}><Form.Item name={["address", "district"]} label={tr("อำเภอ / เขต")}><Input maxLength={80} /></Form.Item></Col>
          <Col {...half}><Form.Item name={["address", "province"]} label={tr("จังหวัด")}><Input maxLength={80} /></Form.Item></Col>
          <Col {...half}><Form.Item name={["address", "postcode"]} label={tr("รหัสไปรษณีย์")} rules={[{ pattern: /^\d{5}$/, message: tr("ตัวเลข 5 หลัก") }]}><Input inputMode="numeric" maxLength={5} /></Form.Item></Col>
          <Col span={24}><Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={500} /></Form.Item></Col>
        </Row>
      </Form>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("บังคับแค่ชื่อ + เบอร์ (กด Enter บันทึกได้เลย) · เบอร์หรือเลขภาษีซ้ำกับลูกค้าที่มีอยู่ = ไม่สร้างใหม่ เลือกลูกค้าเดิมให้ · แก้/เพิ่มทีหลังได้ที่ ข้อมูลหลัก → ลูกค้า")}</Typography.Text>
    </Modal>
  );
}

// ---------- ข้อมูลสุขภาพ ----------
// picker = รายการตัวยาจาก master-data: เลือกแล้วผูก ingredientId (เตือนแพ้ยาตรงตัวยา ไม่พึ่งชื่อ) — พิมพ์เองได้ (ผูกด้วยชื่อ)
const ListEdit = ({ name, label, extra, picker }: { name: string; label: string; extra: { key: string; ph: string }[]; picker?: any[] }) => (
  <Form.List name={name}>
    {(fields, { add, remove }) => (
      <Card size="small" title={label} style={{ marginBottom: 12 }} extra={<Button size="small" icon={<PlusOutlined />} onClick={() => add({})}>{tr("เพิ่ม")}</Button>}>
        {!fields.length && <Typography.Text type="secondary">{tr("ไม่มี")}</Typography.Text>}
        {fields.map((f) => (
          <Row key={f.key} gutter={6} style={{ marginBottom: 6 }}>
            <Col flex="auto">
              {picker ? (
                <Form.Item noStyle shouldUpdate>
                  {(form) => {
                    const linked = form.getFieldValue([name, f.name, "ingredientId"]);
                    return (
                      <>
                        <Form.Item name={[f.name, "name"]} noStyle rules={[{ required: true }]}>
                          <AutoComplete style={{ width: "100%" }} placeholder={tr("ชื่อยา / ตัวยาสามัญ")}
                            options={picker.map((x: any) => ({ value: x.genericName, label: `${x.genericName}${x.nameTh ? ` (${x.nameTh})` : ""}`, id: x.id }))}
                            filterOption={(input, o: any) => o.label.toLowerCase().includes(input.toLowerCase())}
                            onSelect={(_: any, o: any) => form.setFieldValue([name, f.name, "ingredientId"], o.id)}
                            onChange={() => linked && form.setFieldValue([name, f.name, "ingredientId"], null)} />
                        </Form.Item>
                        <Form.Item name={[f.name, "ingredientId"]} hidden><Input /></Form.Item>
                        {linked && <Typography.Text type="success" style={{ fontSize: 11 }}>{tr("ผูกกับตัวยาในระบบ")}</Typography.Text>}
                      </>
                    );
                  }}
                </Form.Item>
              ) : <Form.Item name={[f.name, "name"]} noStyle rules={[{ required: true }]}><Input placeholder={tr("ชื่อ")} /></Form.Item>}
            </Col>
            {extra.map((x) => <Col key={x.key} span={8}><Form.Item name={[f.name, x.key]} noStyle><Input placeholder={x.ph} /></Form.Item></Col>)}
            <Col><Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} /></Col>
          </Row>
        ))}
      </Card>
    )}
  </Form.List>
);

// ---------- ความยินยอม (PDPA: ข้อมูลสุขภาพต้องได้รับความยินยอมโดยชัดแจ้งก่อนบันทึก) ----------
const CONSENT_METHOD: Record<string, string> = { verbal: tr("ยินยอมด้วยวาจา (อ่านให้ฟัง)"), signed: tr("ลงนามในแบบฟอร์ม") };

// แบบฟอร์มให้ลูกค้าลงนาม — ส่งข้อมูลทาง sessionStorage (ไม่ใส่ชื่อลูกค้าใน URL)
export const openConsentForm = (customer: { code: string; name: string } | null, consent: { version: number; text: string }) => {
  sessionStorage.setItem("pos.consent", JSON.stringify({ customer, consent }));
  window.open("/print/pos-consent", "_blank", "width=820,height=900");
};

function ConsentInput({ consent, method, setMethod, agreed, setAgreed }: { consent: any; method: string; setMethod: (v: string) => void; agreed: boolean; setAgreed: (v: boolean) => void }) {
  return (
    <Card size="small" title={tr("ขอความยินยอมจากลูกค้า (ฉบับที่ {0})", consent?.version ?? "-")} style={{ marginBottom: 12 }}>
      <Typography.Paragraph style={{ whiteSpace: "pre-wrap", fontSize: 13, maxHeight: 180, overflow: "auto" }}>{consent?.text}</Typography.Paragraph>
      <Radio.Group value={method} onChange={(e) => setMethod(e.target.value)} options={Object.entries(CONSENT_METHOD).map(([value, label]) => ({ value, label: tr(label) }))} />
      <div style={{ marginTop: 8 }}><Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)}>{tr("แจ้งข้อความข้างต้นแล้ว และลูกค้ายินยอม")}</Checkbox></div>
    </Card>
  );
}

export function HealthDrawer({ api, customer, open, onClose, canEdit, onSaved }: { api: any; customer: { id: string; code: string; name: string } | null; open: boolean; onClose: () => void; canEdit: boolean; onSaved?: () => void }) {
  const h = useLoad<any>(() => (open && customer ? api.sales.get(`/members/${customer.id}/health`) : null), [open, customer?.id]);
  const consent = useLoad<any>(() => (open ? api.sales.get("/health-consent") : null), [open]);
  const [editing, setEditing] = useState(false);
  const [reconsent, setReconsent] = useState(false);
  const [method, setMethod] = useState("verbal");
  const [agreed, setAgreed] = useState(false);
  const [form] = Form.useForm();
  const ingredients = useLoad<any[]>(() => (editing ? api.master.get("/ref/active-ingredient") : null), [editing]);
  useEffect(() => { if (!open) { setEditing(false); setReconsent(false); } setAgreed(false); setMethod("verbal"); }, [open, editing, reconsent]);
  const d = h.data;
  const C = consent.data;
  const hasConsent = !!d?.consentAt;
  const after = () => { setEditing(false); setReconsent(false); h.reload(); onSaved?.(); };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !customer) return;
    if (!hasConsent && !agreed) return message.warning(tr("ต้องได้รับความยินยอมจากลูกค้าก่อนบันทึก"));
    const body: any = { allergies: v.allergies || [], conditions: v.conditions || [], note: v.note || null };
    if (!hasConsent) body.consent = { method, version: C?.version };
    if (await run(api.sales.put(`/members/${customer.id}/health`, body), tr("บันทึกแล้ว"))) after();
  };
  const giveConsent = async () => {
    if (!customer || !agreed) return message.warning(tr("ติ๊กยืนยันว่าลูกค้ายินยอมก่อน"));
    if (await run(api.sales.post(`/members/${customer.id}/health/consent`, { method, version: C?.version }), tr("บันทึกความยินยอมแล้ว"))) after();
  };
  const withdraw = () => {
    let reason = "";
    Modal.confirm({
      title: tr("ถอนความยินยอม — ลบข้อมูลสุขภาพ"),
      content: (
        <div>
          <Typography.Paragraph>{tr("ประวัติแพ้ยา โรคประจำตัว และหมายเหตุของลูกค้ารายนี้จะถูกลบทันที (กู้คืนไม่ได้) ระบบจะไม่เตือนแพ้ยาอีกจนกว่าลูกค้าให้ความยินยอมและบันทึกใหม่")}</Typography.Paragraph>
          <Input placeholder={tr("เหตุผล / หมายเหตุ (ไม่บังคับ)")} onChange={(e) => (reason = e.target.value)} />
        </div>
      ),
      okText: tr("ถอนความยินยอมและลบข้อมูล"),
      okButtonProps: { danger: true },
      onOk: async () => { if (customer && (await run(api.sales.post(`/members/${customer.id}/health/withdraw`, { reason }), tr("ลบข้อมูลสุขภาพแล้ว")))) after(); },
    });
  };
  return (
    <Drawer open={open} onClose={onClose} width={560} title={<span><MedicineBoxOutlined /> {tr("ข้อมูลสุขภาพ")} — {customer?.code} {customer?.name}</span>}
      extra={canEdit && !editing && !reconsent && d && <Button type="primary" onClick={() => { form.setFieldsValue({ allergies: d.allergies, conditions: d.conditions, note: d.note }); setEditing(true); }}>{hasConsent ? tr("แก้ไข") : tr("ขอความยินยอม + บันทึก")}</Button>}>
      <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ข้อมูลอ่อนไหว — ทุกครั้งที่เปิดดูและแก้ไขถูกบันทึกชื่อผู้ใช้")} />
      {d && (
        <Card size="small" style={{ marginBottom: 12 }}>
          {hasConsent ? (
            <Space direction="vertical" size={4} style={{ width: "100%" }}>
              <span><Tag color="green">{tr("ยินยอมแล้ว")}</Tag>{dateTime(d.consentAt)} · {tr(CONSENT_METHOD[d.consentMethod] || d.consentMethod || "-")} · {tr("ฉบับที่ {0}", d.consentVersion ?? "-")} · {d.consentBy}</span>
              {d.consentVersion != null && d.consentCurrentVersion > d.consentVersion && <Typography.Text type="warning" style={{ fontSize: 12 }}>{tr("ข้อความขอความยินยอมเปลี่ยนเป็นฉบับที่ {0} แล้ว — ขอความยินยอมใหม่ได้", d.consentCurrentVersion)}</Typography.Text>}
              <Space wrap>
                {C && <Button size="small" icon={<PrinterOutlined />} onClick={() => openConsentForm(customer, C)}>{tr("พิมพ์แบบฟอร์มให้ลงนาม")}</Button>}
                {canEdit && !editing && !reconsent && <Button size="small" onClick={() => setReconsent(true)}>{tr("ขอความยินยอมใหม่")}</Button>}
                {canEdit && !editing && <Button size="small" danger onClick={withdraw}>{tr("ถอนความยินยอม")}</Button>}
              </Space>
            </Space>
          ) : (
            <Space direction="vertical" size={4}>
              <span><Tag>{tr("ยังไม่ได้รับความยินยอม")}</Tag>{d.withdrawnAt && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ถอนความยินยอมเมื่อ {0} ({1})", dateTime(d.withdrawnAt), d.withdrawnBy)}</Typography.Text>}</span>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("บันทึกแพ้ยา/โรคประจำตัวได้หลังลูกค้ายินยอม — กด \"ขอความยินยอม + บันทึก\"")}</Typography.Text>
              {C && <Button size="small" icon={<PrinterOutlined />} onClick={() => openConsentForm(customer, C)}>{tr("พิมพ์แบบฟอร์มให้ลงนาม")}</Button>}
            </Space>
          )}
        </Card>
      )}
      {reconsent ? (
        <>
          <ConsentInput consent={C} method={method} setMethod={setMethod} agreed={agreed} setAgreed={setAgreed} />
          <Space><Button type="primary" onClick={giveConsent}>{tr("บันทึกความยินยอม")}</Button><Button onClick={() => setReconsent(false)}>{tr("ยกเลิก")}</Button></Space>
        </>
      ) : editing ? (
        <Form form={form} layout="vertical">
          {!hasConsent && <ConsentInput consent={C} method={method} setMethod={setMethod} agreed={agreed} setAgreed={setAgreed} />}
          <ListEdit name="allergies" label={tr("แพ้ยา")} extra={[{ key: "reaction", ph: tr("อาการ") }]} picker={ingredients.data || []} />
          <ListEdit name="conditions" label={tr("โรคประจำตัว")} extra={[{ key: "note", ph: tr("หมายเหตุ") }]} />
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
          <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{tr("ระบบเตือนตอนขายเมื่อตัวยาที่เลือกจากรายการตรงกับตัวยาในสินค้า หรือชื่อที่พิมพ์เอง (3 ตัวอักษรขึ้นไป) ตรงกับชื่อสินค้า/ชื่อตัวยาสามัญ")}</Typography.Paragraph>
          <Space><Button type="primary" onClick={save} disabled={!hasConsent && !agreed}>{tr("บันทึก")}</Button><Button onClick={() => setEditing(false)}>{tr("ยกเลิก")}</Button></Space>
        </Form>
      ) : d ? (
        <>
          <Card size="small" title={tr("แพ้ยา")} style={{ marginBottom: 12 }}>
            {d.allergies?.length ? d.allergies.map((a: any, i: number) => <Tag key={i} color="red" style={{ marginBottom: 4 }}>{a.name}{a.ingredientId ? " ✓" : ""}{a.reaction ? ` — ${a.reaction}` : ""}</Tag>) : <Typography.Text type="secondary">{tr("ไม่มีประวัติ")}</Typography.Text>}
          </Card>
          <Card size="small" title={tr("โรคประจำตัว")} style={{ marginBottom: 12 }}>
            {d.conditions?.length ? d.conditions.map((a: any, i: number) => <Tag key={i} color="orange" style={{ marginBottom: 4 }}>{a.name}{a.note ? ` — ${a.note}` : ""}</Tag>) : <Typography.Text type="secondary">{tr("ไม่มีประวัติ")}</Typography.Text>}
          </Card>
          {d.note && <Typography.Paragraph>{d.note}</Typography.Paragraph>}
          {d.updatedAt && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("แก้ล่าสุด {0} โดย {1}", dateTime(d.updatedAt), d.updatedBy)}</Typography.Text>}
        </>
      ) : <Empty />}
    </Drawer>
  );
}

// ตั้งค่า: ข้อความขอความยินยอม (แก้ = ฉบับใหม่)
export function ConsentSettings({ api, canEdit }: { api: any; canEdit: boolean }) {
  const c = useLoad<any>(() => (api.ready ? api.sales.get("/health-consent") : null), [api]);
  const [text, setText] = useState("");
  useEffect(() => { if (c.data) setText(c.data.text); }, [c.data]);
  const save = async () => { if (await run(api.sales.put("/health-consent", { text }), tr("บันทึกแล้ว"))) c.reload(); };
  return (
    <div style={{ maxWidth: 760 }}>
      <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ข้อความเริ่มต้นร่างโดยผู้พัฒนา — ให้ร้าน/ผู้ดูแลข้อมูลส่วนบุคคลทวนก่อนใช้จริง")}
        description={tr("ข้อมูลสุขภาพ (แพ้ยา/โรคประจำตัว) เป็นข้อมูลอ่อนไหว ต้องได้รับความยินยอมโดยชัดแจ้งก่อนบันทึก · แก้ข้อความ = ฉบับใหม่ ความยินยอมเดิมยังใช้ได้แต่จะแสดงว่าเป็นฉบับเก่า")} />
      <Typography.Paragraph type="secondary">{tr("ฉบับที่ {0}", c.data?.version ?? "-")}{c.data?.updatedBy ? ` · ${tr("แก้ล่าสุด {0} โดย {1}", dateTime(c.data.updatedAt), c.data.updatedBy)}` : ""}</Typography.Paragraph>
      <Input.TextArea rows={10} value={text} onChange={(e) => setText(e.target.value)} disabled={!canEdit} maxLength={5000} showCount />
      <Space style={{ marginTop: 8 }}>
        {canEdit && <Button type="primary" onClick={save} disabled={!c.data || text.trim() === c.data.text}>{tr("บันทึกเป็นฉบับใหม่")}</Button>}
        {c.data && <Button icon={<PrinterOutlined />} onClick={() => openConsentForm(null, { version: c.data.version, text })}>{tr("ดูแบบฟอร์มให้ลงนาม")}</Button>}
      </Space>
    </div>
  );
}

// ---------- แต้มของลูกค้า ----------
const KIND: Record<string, string> = { earn: tr("ได้แต้ม"), redeem: tr("ใช้แต้ม"), expire: tr("หมดอายุ"), reverse_earn: tr("ถอนแต้ม (ยกเลิกบิล)"), restore_redeem: tr("คืนแต้ม (ยกเลิกบิล)"), void_reverse: tr("ได้แต้มกลับ (ยกเลิกใบรับคืน)"), void_restore: tr("ตัดแต้มที่เคยคืน (ยกเลิกใบรับคืน)"), adjust: tr("ปรับมือ") };
export function PointsDrawer({ api, customer, open, onClose, canAdjust, onChanged }: { api: any; customer: { id: string; code: string; name: string } | null; open: boolean; onClose: () => void; canAdjust: boolean; onChanged?: () => void }) {
  const p = useLoad<any>(() => (open && customer ? api.sales.get(`/members/${customer.id}/points`) : null), [open, customer?.id]);
  const [form] = Form.useForm();
  const adjust = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !customer) return;
    if (await run(api.sales.post(`/members/${customer.id}/points/adjust`, v), tr("ปรับแต้มแล้ว"))) { form.resetFields(); p.reload(); onChanged?.(); }
  };
  return (
    <Drawer open={open} onClose={onClose} width={560} title={tr("แต้มสะสม — {0} {1}", customer?.code || "", customer?.name || "")}>
      <Descriptions size="small" column={1} bordered style={{ marginBottom: 12 }}>
        <Descriptions.Item label={tr("แต้มคงเหลือ")}><b style={{ fontSize: 20 }}>{pts(p.data?.balance)}</b></Descriptions.Item>
        {p.data?.nextExpiry && <Descriptions.Item label={tr("หมดอายุถัดไป")}>{tr("{0} แต้ม วันที่ {1}", pts(p.data.nextExpiry.points), dateTime(p.data.nextExpiry.at))}</Descriptions.Item>}
      </Descriptions>
      {canAdjust && (
        <Form form={form} layout="inline" style={{ marginBottom: 12 }}>
          <Form.Item name="points" rules={[{ required: true }]}><InputNumber placeholder={tr("+/− แต้ม")} style={{ width: 120 }} /></Form.Item>
          <Form.Item name="reason" rules={[{ required: true, message: tr("ต้องใส่เหตุผล") }]}><Input placeholder={tr("เหตุผล")} style={{ width: 200 }} /></Form.Item>
          <Button onClick={adjust}>{tr("ปรับแต้ม")}</Button>
        </Form>
      )}
      <Table size="small" rowKey="id" loading={p.loading} dataSource={p.data?.ledger || []} pagination={{ pageSize: 20 }}
        columns={[
          { title: tr("เวลา"), dataIndex: "at", render: dateTime, width: 130 },
          { title: tr("รายการ"), dataIndex: "kind", render: (k) => tr(KIND[k] || k) },
          { title: tr("แต้ม"), dataIndex: "points", align: "right", render: (v) => <span style={{ color: Number(v) < 0 ? "#cf1322" : "#389e0d" }}>{Number(v) > 0 ? "+" : ""}{pts(v)}</span> },
          { title: tr("อ้างอิง"), render: (_, r: any) => [r.docNo, r.reason].filter(Boolean).join(" · ") },
          { title: tr("โดย"), dataIndex: "by" },
        ]} />
    </Drawer>
  );
}

// ---------- ตั้งค่าโปรแกรม/กฎแต้ม (หน้าตั้งค่าหน้าร้าน) ----------
const OP: Record<string, string> = { mul: tr("× คูณ"), add: tr("+ บวก"), sub: tr("− ลบ"), none: tr("ไม่ให้แต้ม") };
const WEEKDAYS = [tr("อา."), tr("จ."), tr("อ."), tr("พ."), tr("พฤ."), tr("ศ."), tr("ส.")];
const EXPIRY: Record<string, string> = { never: tr("ไม่หมดอายุ"), months: tr("นับเดือนจากวันที่ได้"), year_end: tr("สิ้นปี (+ จำนวนปี)") };
const splitList = (s: string) => String(s || "").split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
function condText(c: any) {
  const out: string[] = [];
  if (c.productCodes?.length) out.push(tr("สินค้า {0}", c.productCodes.join(", ")));
  if (c.brands?.length) out.push(tr("ยี่ห้อ {0}", c.brands.join(", ")));
  if (c.categoryIds?.length) out.push(tr("หมวด {0} หมวด", c.categoryIds.length));
  if (c.customerTypes?.length) out.push(tr("ประเภทลูกค้า {0}", c.customerTypes.join(", ")));
  if (c.customerGroupIds?.length) out.push(tr("กลุ่มลูกค้า {0} กลุ่ม", c.customerGroupIds.length));
  if (c.weekdays?.length) out.push(c.weekdays.map((d: number) => tr(WEEKDAYS[d])).join(" "));
  if (c.dateFrom || c.dateTo) out.push(`${c.dateFrom || "…"} – ${c.dateTo || "…"}`);
  if (c.minBill != null) out.push(tr("บิล ≥ {0}", c.minBill));
  return out.join(" · ") || tr("ทุกรายการ");
}

export function LoyaltySettings({ api, canEdit }: { api: any; canEdit: boolean }) {
  const prog = useLoad<any>(() => (api.ready ? api.sales.get("/loyalty/program") : null), [api]);
  const cats = useLoad<any>(() => (api.ready ? api.master.get("/categories") : null), [api]);
  const groups = useLoad<any>(() => (api.ready ? api.master.get("/ref/customer-group") : null), [api]);
  const types = useLoad<any>(() => (api.ready ? api.master.get("/ref/customer-type") : null), [api]);
  const [pf] = Form.useForm();
  const [rf] = Form.useForm();
  const [rule, setRule] = useState<any>(null); // {} = ใหม่
  const P = prog.data;
  const target = Form.useWatch("target", rf);
  const op = Form.useWatch("op", rf);
  const expiryMode = Form.useWatch("expiryMode", pf);
  useEffect(() => { if (P) pf.setFieldsValue({ ...P, earnPerBaht: Number(P.earnPerBaht), redeemValue: Number(P.redeemValue), redeemMin: Number(P.redeemMin), redeemMaxPct: Number(P.redeemMaxPct), eligibleTypes: P.eligibleTypes || [] }); }, [P, pf]);
  const catOpts = (Array.isArray(cats.data) ? cats.data : cats.data?.rows || []).map((c: any) => ({ value: c.id, label: c.path || c.nameTh || c.name || c.code }));
  const refOpts = (d: any, val = "id") => (Array.isArray(d) ? d : d?.rows || []).filter((x: any) => x.active !== false).map((x: any) => ({ value: x[val], label: x.name || x.nameTh || x.code }));
  const saveProg = async () => {
    const v = await pf.validateFields().catch(() => null);
    if (v && (await run(api.sales.put("/loyalty/program", { ...v, eligibleTypes: v.eligibleTypes?.length ? v.eligibleTypes : null }), tr("บันทึกแล้ว")))) prog.reload();
  };
  const openRule = (r: any) => {
    setRule(r);
    const c = r.cond || {};
    rf.setFieldsValue({ name: r.name, target: r.target || "line", op: r.op || "mul", value: r.value != null ? Number(r.value) : 2, stop: !!r.stop, active: r.active !== false, sortOrder: r.sortOrder ?? 0,
      productCodes: (c.productCodes || []).join(", "), brands: (c.brands || []).join(", "), categoryIds: c.categoryIds || [], customerTypes: c.customerTypes || [], customerGroupIds: c.customerGroupIds || [], weekdays: c.weekdays || [], dateFrom: c.dateFrom || "", dateTo: c.dateTo || "", minBill: c.minBill ?? null });
  };
  const saveRule = async () => {
    const v = await rf.validateFields().catch(() => null);
    if (!v) return;
    const cond: any = { productCodes: splitList(v.productCodes), brands: splitList(v.brands), categoryIds: v.categoryIds, customerTypes: v.customerTypes, customerGroupIds: v.customerGroupIds, weekdays: v.weekdays, dateFrom: v.dateFrom || null, dateTo: v.dateTo || null, minBill: v.minBill ?? null };
    const b = { name: v.name, target: v.target, op: v.op, value: v.op === "none" ? 0 : v.value, stop: v.stop, active: v.active, sortOrder: v.sortOrder, cond };
    const r = rule?.id ? await run(api.sales.put(`/loyalty/rules/${rule.id}`, b), tr("บันทึกแล้ว")) : await run(api.sales.post("/loyalty/rules", b), tr("เพิ่มแล้ว"));
    if (r) { setRule(null); prog.reload(); }
  };
  const delRule = (r: any) => Modal.confirm({ title: tr("ลบกฎ \"{0}\"?", r.name), okButtonProps: { danger: true }, onOk: async () => { if (await run(api.sales.delete(`/loyalty/rules/${r.id}`), tr("ลบแล้ว"))) prog.reload(); } });
  if (!P) return <Card loading={prog.loading} />;
  return (
    <div>
      <Card size="small" title={tr("โปรแกรมแต้ม")} style={{ marginBottom: 12 }} extra={canEdit && <Button type="primary" onClick={saveProg}>{tr("บันทึก")}</Button>}>
        <Form form={pf} layout="vertical" disabled={!canEdit}>
          <Row gutter={12}>
            <Col xs={24} md={8}><Form.Item name="name" label={tr("ชื่อโปรแกรม")} rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col xs={12} md={4}><Form.Item name="active" label={tr("เปิดใช้")} valuePropName="checked"><Switch /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="earnPerBaht" label={tr("ทุกกี่บาทได้ 1 แต้ม")} rules={[{ required: true }]}><InputNumber min={0.01} style={{ width: "100%" }} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="rounding" label={tr("ปัดแต้ม")}><Select options={[{ value: "floor", label: tr("ปัดลง") }, { value: "round", label: tr("ปัดตามหลัก") }, { value: "none", label: tr("ไม่ปัด (ทศนิยม 2)") }]} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="redeemValue" label={tr("1 แต้ม = กี่บาท")} rules={[{ required: true }]}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="redeemMin" label={tr("ใช้แต้มขั้นต่ำ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="redeemMaxPct" label={tr("ใช้แต้มลดได้สูงสุด (% ของบิล)")}><InputNumber min={1} max={100} style={{ width: "100%" }} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="expiryMode" label={tr("แต้มหมดอายุ")}><Select options={Object.entries(EXPIRY).map(([value, label]) => ({ value, label: tr(label) }))} /></Form.Item></Col>
            {expiryMode !== "never" && <Col xs={12} md={6}><Form.Item name="expiryMonths" label={expiryMode === "months" ? tr("จำนวนเดือน") : tr("เลื่อนกี่ปี (0 = สิ้นปีนี้)")}><InputNumber min={0} max={120} style={{ width: "100%" }} /></Form.Item></Col>}
            <Col xs={24} md={12}><Form.Item name="eligibleTypes" label={tr("ประเภทลูกค้าที่ได้แต้ม (ว่าง = ทุกประเภทที่เลือกลูกค้าในบิล)")}><Select mode="multiple" allowClear options={refOpts(types.data, "code")} /></Form.Item></Col>
          </Row>
        </Form>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("แต้มคิดจากยอดหลังส่วนลด (รวมส่วนลดจากแต้ม) · ใช้แต้ม = ส่วนลดท้ายบิล · ยกเลิกบิล = คืนแต้มที่ใช้และถอนแต้มที่ได้")}</Typography.Text>
      </Card>
      <Card size="small" title={tr("กฎเพิ่ม/ลด/คูณแต้ม (ทำตามลำดับ)")} extra={canEdit && <Button icon={<PlusOutlined />} onClick={() => openRule({})}>{tr("เพิ่มกฎ")}</Button>}>
        <Table size="small" rowKey="id" pagination={false} dataSource={P.rules}
          columns={[
            { title: "#", dataIndex: "sortOrder", width: 50 },
            { title: tr("ชื่อกฎ"), dataIndex: "name", render: (v, r: any) => <span>{v} {!r.active && <Tag>{tr("ปิด")}</Tag>}</span> },
            { title: tr("ใช้กับ"), dataIndex: "target", render: (v) => (v === "bill" ? tr("ทั้งบิล") : tr("รายสินค้า")) },
            { title: tr("เงื่อนไข"), dataIndex: "cond", render: condText },
            { title: tr("คิดแต้ม"), render: (_, r: any) => `${tr(OP[r.op])}${r.op === "none" ? "" : " " + Number(r.value)}${r.stop ? " · " + tr("หยุด") : ""}` },
            { title: "", width: 120, render: (_, r: any) => canEdit && <Space><Button size="small" onClick={() => openRule(r)}>{tr("แก้")}</Button><Button size="small" danger icon={<DeleteOutlined />} onClick={() => delRule(r)} /></Space> },
          ]} />
      </Card>
      <Modal open={!!rule} onCancel={() => setRule(null)} onOk={saveRule} width={680} title={rule?.id ? tr("แก้กฎแต้ม") : tr("เพิ่มกฎแต้ม")} destroyOnClose={false}>
        <Form form={rf} layout="vertical">
          <Row gutter={12}>
            <Col span={14}><Form.Item name="name" label={tr("ชื่อกฎ")} rules={[{ required: true }]}><Input placeholder={tr("เช่น วันพุธแต้ม × 2")} /></Form.Item></Col>
            <Col span={5}><Form.Item name="sortOrder" label={tr("ลำดับ")}><InputNumber style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={5}><Form.Item name="active" label={tr("เปิดใช้")} valuePropName="checked"><Switch /></Form.Item></Col>
            <Col span={8}><Form.Item name="target" label={tr("ใช้กับ")}><Select options={[{ value: "line", label: tr("รายสินค้า") }, { value: "bill", label: tr("ทั้งบิล") }]} /></Form.Item></Col>
            <Col span={8}><Form.Item name="op" label={tr("คิดแต้ม")}><Select options={Object.entries(OP).map(([value, label]) => ({ value, label: tr(label) }))} /></Form.Item></Col>
            <Col span={8}>{op !== "none" && <Form.Item name="value" label={tr("ค่า")} rules={[{ required: true }]}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>}</Col>
            {target !== "bill" && (
              <>
                <Col span={12}><Form.Item name="productCodes" label={tr("รหัสสินค้า (คั่นด้วย , )")}><Input /></Form.Item></Col>
                <Col span={12}><Form.Item name="brands" label={tr("รหัสยี่ห้อ (คั่นด้วย , )")}><Input /></Form.Item></Col>
                <Col span={24}><Form.Item name="categoryIds" label={tr("หมวดสินค้า")}><Select mode="multiple" allowClear showSearch optionFilterProp="label" options={catOpts} /></Form.Item></Col>
              </>
            )}
            <Col span={12}><Form.Item name="customerTypes" label={tr("ประเภทลูกค้า")}><Select mode="multiple" allowClear options={refOpts(types.data, "code")} /></Form.Item></Col>
            <Col span={12}><Form.Item name="customerGroupIds" label={tr("กลุ่มลูกค้า")}><Select mode="multiple" allowClear options={refOpts(groups.data)} /></Form.Item></Col>
            <Col span={12}><Form.Item name="weekdays" label={tr("วันในสัปดาห์")}><Select mode="multiple" allowClear options={WEEKDAYS.map((d, i) => ({ value: i, label: tr(d) }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="minBill" label={tr("ยอดบิลขั้นต่ำ (บาท)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="dateFrom" label={tr("ตั้งแต่วันที่ (YYYY-MM-DD)")}><Input type="date" /></Form.Item></Col>
            <Col span={12}><Form.Item name="dateTo" label={tr("ถึงวันที่ (YYYY-MM-DD)")}><Input type="date" /></Form.Item></Col>
            <Col span={24}><Form.Item name="stop" valuePropName="checked" label={tr("เข้าเงื่อนไขแล้วไม่ดูกฎถัดไป")}><Switch /></Form.Item></Col>
          </Row>
        </Form>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ว่าง = ไม่จำกัด · กฎรายสินค้าคิดก่อน แล้วรวม แล้วจึงคิดกฎทั้งบิล · ไม่ติดลบ")}</Typography.Text>
      </Modal>
    </div>
  );
}
