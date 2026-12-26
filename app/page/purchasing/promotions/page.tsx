"use client";
// โปรโมชั่นของแถม ฝั่งขาย (spec sales-promo v0.4) — ทีมโปรสร้าง/แก้ → พี่แจ็คอนุมัติ; ใช้ในรายงานยอดขายและวิเคราะห์โปร
// โปรที่อนุมัติแล้ว → หน้าขาย (POS) ใส่ของแถม/ส่วนลดให้เอง; งบของแถมจากบริษัท (ชุด) หมด = POS หยุดให้; ใบเบิกคืนอยู่หน้า promo-claims
import { tr } from "@/app/lib/pif/i18n";
import { BarChartOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Form, Input, InputNumber, message, Modal, Radio, Row, Segmented, Select, Space, Statistic, Switch, Table, Tag, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { monthLabel, MonthBars } from "@/app/lib/pif/month-bars";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductMultiPicker, ProductPicker, SupplierSelect, useProductNames, useProductUnits, useSuppliers } from "@/app/lib/pif/pickers";

const STATUS: Record<string, [string, string]> = { draft: [tr("ร่าง"), "default"], pending: [tr("รอพี่แจ็คอนุมัติ"), "orange"], approved: [tr("อนุมัติแล้ว"), "green"], rejected: [tr("ไม่อนุมัติ"), "red"], ended: [tr("จบแล้ว"), "default"] };
const SCOPE: Record<string, string> = { products: tr("สินค้าที่เลือก"), supplier: tr("สินค้าทั้งบริษัท"), department: tr("สินค้าทั้งแผนก"), any: tr("สินค้าอะไรก็ได้ในร้าน") };
const CAP: Record<string, string> = { none: tr("ไม่จำกัด"), bill: tr("ต่อบิล"), customer: tr("ต่อร้านลูกค้า ตลอดโปร"), total: tr("รวมทั้งโปร (ของแถมหมด = จบโปร)") };
// ค่าที่ส่ง backend เป็นภาษาไทยเสมอ (backend ตรวจรายการนี้) — แปลเฉพาะป้าย
const CHANNELS = [tr("หน้าร้าน"), tr("เว็บ"), tr("สายส่ง"), tr("ขนส่งเอกชน"), tr("ลูกค้าเครดิต")].map((v) => ({ value: v, label: tr(v) }));
const VERDICT_COLOR: Record<string, string> = { go: "green", stop: "red", watch: "gold", too_early: "default" };

function FreeItemRow({ name, remove }: { name: number; remove: () => void }) {
  const proId = Form.useWatch(["freeItems", name, "proId"]);
  const units = useProductUnits(proId);
  const form = Form.useFormInstance();
  return (
    <Space wrap align="start">
      <Form.Item name={[name, "proId"]} rules={[{ required: true, message: tr("เลือกของแถม") }]} style={{ width: 300, marginBottom: 8 }}><ProductPicker /></Form.Item>
      <Form.Item name={[name, "qty"]} rules={[{ required: true, message: tr("จำนวน") }]} style={{ marginBottom: 8 }}><InputNumber min={0.001} placeholder={tr("จำนวน")} /></Form.Item>
      <Form.Item name={[name, "unitName"]} rules={[{ required: true, message: tr("หน่วย") }]} style={{ width: 130, marginBottom: 8 }}>
        <Select placeholder={tr("หน่วย")} options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))}
          onChange={(v) => form.setFieldValue(["freeItems", name, "unitNum"], units.find((u) => u.unitName === v)?.unitNum || 1)} />
      </Form.Item>
      <Form.Item name={[name, "unitNum"]} hidden><InputNumber /></Form.Item>
      <Form.Item name={[name, "altProId"]} style={{ width: 260, marginBottom: 8 }} tooltip={tr("ของแถมหมด → แถมตัวนี้แทน (จำนวน/หน่วยเท่าเดิม)")}><ProductPicker placeholder={tr("ตัวสำรอง (ถ้าของแถมหมด)")} /></Form.Item>
      <Button icon={<DeleteOutlined />} onClick={remove} />
    </Space>
  );
}

function PromoForm({ form }: { form: any }) {
  const { byId } = useSuppliers();
  const scopeType = Form.useWatch("scopeType", form);
  const countBy = Form.useWatch("countBy", form);
  const rewardType = Form.useWatch("rewardType", form);
  const capType = Form.useWatch("capType", form);
  const scopeSupplier = Form.useWatch("scopeSupplier", form);
  const funders = Form.useWatch("funders", form) || [];
  const scopePro = Form.useWatch("scopeIds", form) || [];
  const units = useProductUnits(scopeType === "products" && scopePro.length === 1 ? scopePro[0] : undefined);
  return (
    <Form form={form} layout="vertical">
      <Form.Item name="name" label={tr("ชื่อโปร")} rules={[{ required: true, message: tr("ใส่ชื่อโปร") }]}><Input placeholder={tr("เช่น ซื้อ 10 แถม 1 พาราเซตามอล")} /></Form.Item>
      <Form.Item name="scopeType" label={tr("ซื้ออะไร")}><Segmented options={Object.entries(SCOPE).map(([value, label]) => ({ value, label }))} /></Form.Item>
      {scopeType === "products" && <Form.Item name="scopeIds" label={tr("สินค้าในโปร (หลายตัวนับรวมกัน)")} rules={[{ required: true, message: tr("เลือกสินค้า") }]}><ProductMultiPicker /></Form.Item>}
      {(scopeType === "supplier" || scopeType === "department") && (
        <Space wrap>
          <Form.Item name="scopeSupplier" label={tr("บริษัท")} rules={[{ required: true, message: tr("เลือกบริษัท") }]} style={{ width: 340 }}><SupplierSelect activeOnly={false} /></Form.Item>
          {scopeType === "department" && (
            <Form.Item name="scopeDepartment" label={tr("แผนก")} rules={[{ required: true, message: tr("เลือกแผนก") }]} style={{ width: 260 }}>
              <Select options={(byId[scopeSupplier]?.departments || []).map((d) => ({ value: d.id, label: d.name }))} />
            </Form.Item>
          )}
        </Space>
      )}
      <Space wrap align="end">
        <Form.Item name="countBy" label={tr("นับแบบ")}><Radio.Group optionType="button" options={[{ value: "qty", label: tr("จำนวน") }, { value: "amount", label: tr("ยอดเงิน (หลังหักส่วนลด)") }]} /></Form.Item>
        <Form.Item name="minValue" label={countBy === "amount" ? tr("ซื้อครบ (บาท)") : tr("ซื้อครบ (จำนวน)")} rules={[{ required: true, message: tr("ใส่ขั้นต่ำ") }]}><InputNumber min={0.01} style={{ width: 140 }} /></Form.Item>
        {countBy === "qty" && (
          <Form.Item name="unitName" label={tr("หน่วยที่นับ")} tooltip={tr("สินค้าหลายตัว → นับเป็นหน่วยย่อย")}>
            {units.length ? <Select style={{ width: 140 }} allowClear options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))} onChange={(v) => form.setFieldValue("unitNum", units.find((u) => u.unitName === v)?.unitNum || 1)} /> : <Input style={{ width: 140 }} placeholder={tr("หน่วยย่อย")} />}
          </Form.Item>
        )}
        <Form.Item name="unitNum" hidden><InputNumber /></Form.Item>
        <Form.Item name="repeat" label={tr("แถมซ้ำทุกครั้งที่ครบ")} valuePropName="checked"><Switch /></Form.Item>
      </Space>
      <Form.Item name="rewardType" label={tr("ได้รับ")}><Radio.Group optionType="button" options={[{ value: "free", label: tr("ของแถม") }, { value: "discount", label: tr("ลดเงิน (บาท)") }]} /></Form.Item>
      {rewardType === "discount" ? (
        <Form.Item name="discountAmt" label={tr("ลด (บาท)")} rules={[{ required: true, message: tr("ใส่จำนวนเงิน") }]}><InputNumber min={0.01} /></Form.Item>
      ) : (
        <Form.List name="freeItems">
          {(fields, { add, remove }) => (
            <Card size="small" title={tr("ของแถม (หลายรายการได้)")} style={{ marginBottom: 12 }} extra={<Button size="small" icon={<PlusOutlined />} onClick={() => add({ qty: 1 })}>{tr("เพิ่ม")}</Button>}>
              {fields.map((f) => <FreeItemRow key={f.key} name={f.name} remove={() => remove(f.name)} />)}
            </Card>
          )}
        </Form.List>
      )}
      <Space wrap>
        <Form.Item name="dates" label={tr("ช่วงเวลา")} rules={[{ required: true, message: tr("เลือกวันเริ่ม–สิ้นสุด") }]}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item>
        <Form.Item name="capType" label={tr("เพดานของแถม (ชุด)")}><Select style={{ width: 260 }} options={Object.entries(CAP).map(([value, label]) => ({ value, label }))} /></Form.Item>
        {capType && capType !== "none" && <Form.Item name="capValue" label={tr("กี่ชุด")} rules={[{ required: true, message: tr("ใส่จำนวนชุด") }]}><InputNumber min={1} /></Form.Item>}
      </Space>
      <Form.Item name="channels" label={tr("ช่องทาง (ไม่เลือก = ทุกช่องทาง)")}><Checkbox.Group options={CHANNELS} /></Form.Item>
      <Form.List name="funders">
        {(fields, { add, remove }) => (
          <Card size="small" title={tr("บริษัทออกงบ / ให้ของแถม (ไม่ใส่ = ร้านออกเอง)")} style={{ marginBottom: 12 }} extra={<Button size="small" icon={<PlusOutlined />} onClick={() => add({ kind: "goods" })}>{tr("เพิ่มบริษัท")}</Button>}>
            {fields.map((f) => (
              <Space key={f.key} wrap align="start">
                <Form.Item name={[f.name, "supplierId"]} rules={[{ required: true, message: tr("เลือกบริษัท") }]} style={{ width: 300, marginBottom: 8 }}><SupplierSelect activeOnly={false} /></Form.Item>
                <Form.Item name={[f.name, "kind"]} style={{ marginBottom: 8 }}><Radio.Group optionType="button" options={[{ value: "goods", label: tr("ให้เป็นของ") }, { value: "money", label: tr("ให้เป็นเงิน") }]} /></Form.Item>
                <Form.Item name={[f.name, "qty"]} style={{ marginBottom: 8 }} tooltip={tr("ของแถมที่ได้มา (ชุด) — หมดแล้วจบโปร")}><InputNumber min={0} placeholder={tr("จำนวนของแถม")} /></Form.Item>
                {funders[f.name]?.kind === "money" && <Form.Item name={[f.name, "money"]} rules={[{ required: true, message: tr("ใส่เงิน") }]} style={{ marginBottom: 8 }}><InputNumber min={0} placeholder={tr("เงิน (บาท)")} /></Form.Item>}
                <Form.Item name={[f.name, "note"]} style={{ width: 220, marginBottom: 8 }}><Input placeholder={tr("เงื่อนไขของบริษัท")} /></Form.Item>
                <Button icon={<DeleteOutlined />} onClick={() => remove(f.name)} />
              </Space>
            ))}
            {funders.length > 0 && <Form.Item name="claimable" valuePropName="checked" style={{ marginBottom: 0 }}><Checkbox>{tr("เคลมต้นทุนของแถมคืนจากบริษัทได้")}</Checkbox></Form.Item>}
          </Card>
        )}
      </Form.List>
      <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} /></Form.Item>
    </Form>
  );
}

const toForm = (p: any) => ({
  ...p,
  scopeIds: p.scopeType === "products" ? p.scopeIds : undefined,
  scopeSupplier: p.scopeType === "supplier" ? p.scopeIds[0] : undefined,
  scopeDepartment: p.scopeType === "department" ? p.scopeIds[0] : undefined,
  minValue: Number(p.minValue),
  discountAmt: p.discountAmt === null ? undefined : Number(p.discountAmt),
  dates: [dayjs(p.startDate), dayjs(p.endDate)],
});

function fromForm(v: any, byId: Record<string, any>) {
  let scopeIds: string[] = [];
  if (v.scopeType === "products") scopeIds = v.scopeIds || [];
  if (v.scopeType === "supplier") scopeIds = [v.scopeSupplier];
  if (v.scopeType === "department") scopeIds = [v.scopeDepartment];
  void byId;
  return { ...v, scopeIds, startDate: v.dates[0].format("YYYY-MM-DD"), endDate: v.dates[1].format("YYYY-MM-DD"), dates: undefined, scopeSupplier: undefined, scopeDepartment: undefined };
}

function Analysis({ id, onClose }: { id: string; onClose: () => void }) {
  const api = usePif();
  const { data: a } = useLoad<any>(() => (api.ready ? api.purchasing.get(`/promotions/${id}/analysis`) : null), [api, id]);
  return (
    <Drawer open width="min(900px, 100vw)" title={a ? tr("วิเคราะห์โปร · {0}", a.promo.name) : tr("วิเคราะห์โปร")} onClose={onClose}>
      {a && (
        <>
          <Space style={{ marginBottom: 12 }} wrap>
            <Tag color={VERDICT_COLOR[a.verdict]} style={{ fontSize: 16, padding: "4px 12px" }}>{a.verdictLabel}</Tag>
            <Typography.Text type="secondary">{tr("เกณฑ์ยอดโต ≥")}{" "}{a.threshold}{tr("% · เทียบค่าเฉลี่ย")}{" "}{a.baselineMonths.length}{" "}{tr("เดือนก่อนเริ่มโปร · สินค้าในโปร")}{" "}{a.products ?? tr("ทุกสินค้า")}</Typography.Text>
          </Space>
          <Row gutter={12} style={{ marginBottom: 12 }}>
            <Col span={6}><Card size="small"><Statistic title={tr("เฉลี่ยก่อนโปร / เดือน")} value={a.baselineAvg} precision={0} /></Card></Col>
            <Col span={6}><Card size="small"><Statistic title={tr("เฉลี่ยช่วงโปร / เดือน")} value={a.duringAvg ?? "-"} precision={0} /></Card></Col>
            <Col span={6}><Card size="small"><Statistic title={tr("ยอดโต")} value={a.growthPct ?? "-"} precision={1} suffix={a.growthPct !== null ? "%" : ""} valueStyle={{ color: (a.growthPct ?? 0) >= a.threshold ? "#389e0d" : (a.growthPct ?? 0) <= 0 ? "#cf1322" : undefined }} /></Card></Col>
            <Col span={6}><Card size="small"><Statistic title={tr("ยอดขายเพิ่ม (บาท)")} value={a.extraSales ?? "-"} precision={0} /></Card></Col>
          </Row>
          <MonthBars data={a.series.map((s: any) => ({ month: s.month, total: s.amount, tone: s.phase, tip: tr("ปีก่อน {0}{1}", money(s.lastYear), s.complete ? "" : tr(" · เดือนยังไม่จบ")) }))} line={{ value: a.baselineAvg, label: tr("เฉลี่ยก่อนโปร") }} />
          <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{tr("เขียว = ก่อนโปร · ส้ม = ช่วงโปร · เทา = หลังจบโปร (ดูยอดตกเพราะลูกค้าตุนของ)")}{a.afterDropPct !== null ? tr(" — หลังจบโปรเทียบก่อนโปร {0}{1}%", a.afterDropPct > 0 ? "+" : "", a.afterDropPct) : ""}
          </Typography.Paragraph>
          <Table scroll={{ x: "max-content" }} rowKey="month" size="small" pagination={false} dataSource={a.series} columns={[
            { title: tr("เดือน"), dataIndex: "month", render: (m, s: any) => <>{monthLabel(m)} {s.phase === "during" && <Tag color="orange">{tr("โปร")}</Tag>}{!s.complete && <Tag>{tr("ยังไม่จบเดือน")}</Tag>}</> },
            { title: tr("ยอดขาย (บาท)"), dataIndex: "amount", align: "right", render: money },
            { title: tr("เทียบเฉลี่ยก่อนโปร"), align: "right", render: (_, s: any) => (a.baselineAvg ? `${(((s.amount - a.baselineAvg) / a.baselineAvg) * 100).toFixed(1)}%` : "-") },
            { title: tr("เดือนเดียวกันปีก่อน"), dataIndex: "lastYear", align: "right", render: money },
          ]} />
          {a.bills ? (
            <Card size="small" style={{ marginTop: 12 }} title={tr("ผลจากบิลขายหน้าร้าน (บิลที่ได้โปรนี้)")}>
              <Row gutter={12}>
                <Col span={6}><Statistic title={tr("บิล / ชุดที่ให้")} value={`${a.bills.bills} / ${a.bills.sets}`} /></Col>
                <Col span={6}><Statistic title={tr("ยอดขายสินค้าในโปร")} value={a.bills.salesAmount} precision={2} /></Col>
                <Col span={6}><Statistic title={tr("กำไรขั้นต้น")} value={a.bills.grossProfit} precision={2} /></Col>
                <Col span={6}><Statistic title={tr("ต้นทุนของแถม")} value={a.bills.freeCost} precision={2} /></Col>
              </Row>
              <Row gutter={12} style={{ marginTop: 8 }}>
                <Col span={6}><Statistic title={tr("บริษัทออก (เบิกคืนได้)")} value={a.bills.fundedCost} precision={2} /></Col>
                <Col span={6}><Statistic title={tr("ร้านออกเอง")} value={a.bills.shopFreeCost} precision={2} /></Col>
                <Col span={6}><Statistic title={tr("ส่วนลดจากโปร")} value={a.bills.discount} precision={2} /></Col>
                <Col span={6}><Statistic title={tr("กำไรสุทธิจากบิลที่ได้โปร")} value={a.bills.netProfit} precision={2} valueStyle={{ color: a.bills.netProfit >= 0 ? "#389e0d" : "#cf1322" }} /></Col>
              </Row>
              <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>{tr("กำไรสุทธิ = กำไรขั้นต้น − ของแถมที่ร้านออก − ส่วนลดจากโปร + มูลค่าของแถมที่หักตอนรับคืน · ยอดขายก่อนส่วนลดท้ายบิล · กราฟด้านบนยังเป็นยอดขายรวมรายเดือน")}</Typography.Paragraph>
            </Card>
          ) : <Alert style={{ marginTop: 12 }} type="info" showIcon message={tr("ยังไม่มีผลจากบิลขาย (ยังไม่เชื่อมระบบขาย หรือโปรยังไม่ถูกใช้ในบิล)")} />}
        </>
      )}
    </Drawer>
  );
}

export default function PromotionsPage() {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const { byId } = useSuppliers();
  const [status, setStatus] = useState<string>("");
  // โปรที่ยกจาก MemberSoft (VAL-0028): ค่าเริ่มไม่ปนรายการ — เลือก "ยกจาก MemberSoft" เพื่อดู/เปิดโปร
  const [source, setSource] = useState<string>("");
  const [legacyOnly, setLegacyOnly] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const list = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/promotions", { params: { status: status || undefined, source: source || undefined, legacyActive: legacyOnly ? "1" : undefined, q: q || undefined } }) : null), [api, status, source, legacyOnly, q]);
  const imp = useLoad<any>(() => (api.ready ? api.purchasing.get("/promotions-import/summary") : null), [api]);
  const [editing, setEditing] = useState<any>(null); // {} = ใหม่
  const [viewing, setViewing] = useState<string>();
  const [analysis, setAnalysis] = useState<string>();
  const [form] = Form.useForm();
  const detail = useLoad<any>(() => (api.ready && viewing ? api.purchasing.get(`/promotions/${viewing}`) : null), [api, viewing]);
  const names = useProductNames([...(list.data || []).flatMap((p) => [...(p.scopeType === "products" ? p.scopeIds : []), ...p.freeItems.map((f: any) => f.proId)])]);
  const canEdit = can("promo.edit");

  const open = (p?: any) => {
    form.resetFields();
    form.setFieldsValue(p ? toForm(p) : { scopeType: "products", countBy: "qty", repeat: true, rewardType: "free", capType: "none", freeItems: [{ qty: 1 }], funders: [], channels: [] });
    setEditing(p || {});
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = fromForm(v, byId);
    const r = editing.id ? await run(api.purchasing.put(`/promotions/${editing.id}`, body), editing.status === "approved" ? tr("บันทึกแล้ว — รอพี่แจ็คอนุมัติใหม่") : tr("บันทึกแล้ว")) : await run(api.purchasing.post("/promotions", body), tr("สร้างร่างโปรแล้ว"));
    if (r) { setEditing(null); list.reload(); detail.reload(); }
  };
  const act = async (id: string, path: string, ok: string, body?: any) => { if (await run(api.purchasing.post(`/promotions/${id}/${path}`, body), ok)) { list.reload(); detail.reload(); } };
  const bulkOpen = (body: any, count: number) => Modal.confirm({
    title: tr("เปิดโปร MemberSoft {0} โปร?", count),
    content: tr("โปรจะใช้ที่หน้าขายทันที (ไม่มีวันหมด ปิดเองได้ด้วยปุ่มจบโปร) · ผู้ออกของแถมยังเป็นร้าน — โปรที่บริษัทออกให้แก้ทีละโปรเพื่อเบิกคืนได้"),
    okText: tr("เปิดโปร"), cancelText: tr("ยกเลิก"),
    onOk: async () => { const r: any = await run(api.purchasing.post("/promotions-import/approve", body)); if (r) { message.success(tr("เปิดแล้ว {0} โปร", r.approved)); setSel([]); list.reload(); imp.reload(); } },
  });
  const ask = (title: string, fn: (reason: string) => any) => {
    let reason = "";
    Modal.confirm({ title, content: <Input.TextArea rows={3} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />, okText: tr("ยืนยัน"), cancelText: tr("ยกเลิก"), onOk: async () => { if (!reason.trim()) throw new Error(); await fn(reason.trim()); } });
  };
  const describe = (p: any) => {
    const scope = p.scopeType === "products" ? p.scopeIds.map((x: string) => names[x] || x).join(", ") : p.scopeType === "supplier" ? byId[p.scopeIds[0]]?.name : p.scopeType === "department" ? byId[Object.keys(byId).find((k) => byId[k].departments.some((d) => d.id === p.scopeIds[0])) || ""]?.departments.find((d) => d.id === p.scopeIds[0])?.name : tr("สินค้าอะไรก็ได้");
    const reward = p.rewardType === "discount" ? tr("ลด {0} บาท", money(p.discountAmt)) : tr("แถม {0}", p.freeItems.map((f: any) => `${names[f.proId] || f.proId} ${f.qty} ${f.unitName}`).join(" + "));
    return tr("ซื้อ {0} ครบ {1} {2}{3}", scope || "-", p.countBy === "amount" ? tr("{0} บาท", money(p.minValue)) : `${Number(p.minValue)} ${p.unitName || tr("หน่วย")}`, reward, p.repeat ? tr(" (แถมซ้ำ)") : "");
  };
  const d = detail.data;

  return (
    <div>
      <PageCard title={tr("โปรโมชั่นของแถม")} extra={canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => open()}>{tr("สร้างโปร")}</Button>}>
        <Alert style={{ marginBottom: 12 }} type="info" showIcon message={tr("โปรที่อนุมัติแล้วใช้ที่หน้าขายหน้าร้าน (ช่องทาง \"หน้าร้าน\") — ระบบใส่ของแถม/ส่วนลดในบิลให้เอง · ของแถมที่แจกและใบเบิกคืนจากบริษัทอยู่ที่เมนู \"ของแถมที่แจก / ใบเบิกคืน\"")} />
        <Space wrap style={{ marginBottom: 12 }}>
          <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "", label: tr("ทั้งหมด") }, ...Object.entries(STATUS).map(([value, [label]]) => ({ value, label }))]} />
          <Segmented value={source} onChange={(v) => { setSource(String(v)); setSel([]); if (v !== "membersoft") setLegacyOnly(false); }} options={[{ value: "", label: tr("โปรทั้งหมด") }, { value: "manual", label: tr("ตั้งในระบบนี้") }, { value: "membersoft", label: tr("ยกจาก MemberSoft") }]} />
          {source === "membersoft" && <Checkbox checked={legacyOnly} onChange={(e) => setLegacyOnly(e.target.checked)}>{tr("เฉพาะที่เปิดอยู่ใน MemberSoft")}</Checkbox>}
          <Input.Search allowClear placeholder={tr("ค้นเลขที่ / ชื่อโปร / ชื่อสินค้า")} style={{ width: 260 }} onSearch={(v) => setQ(v.trim())} />
        </Space>
        {imp.data?.total > 0 && (
          <Alert style={{ marginBottom: 12 }} type={imp.data.legacyActiveDraft ? "warning" : "success"} showIcon
            message={tr("โปรที่ยกจาก MemberSoft {0} โปร — ยังปิด {1} · เปิดแล้ว {2}", imp.data.total, imp.data.draft, imp.data.approved)}
            description={imp.data.legacyActiveDraft ? tr("เปิดอยู่ใน MemberSoft แต่ยังปิดในระบบนี้ {0} โปร", imp.data.legacyActiveDraft) : undefined}
            action={can("promo.approve") && imp.data.legacyActiveDraft > 0 && <Button type="primary" onClick={() => bulkOpen({ legacyActive: true }, imp.data.legacyActiveDraft)}>{tr("เปิดทีเดียว ({0})", imp.data.legacyActiveDraft)}</Button>} />
        )}
        {source === "membersoft" && can("promo.approve") && sel.length > 0 && (
          <Space style={{ marginBottom: 8 }}><Button onClick={() => bulkOpen({ ids: sel }, sel.length)}>{tr("เปิดโปรที่เลือก ({0})", sel.length)}</Button></Space>
        )}
        <Table rowKey="id" loading={list.loading} dataSource={list.data || []} scroll={{ x: 900 }}
          rowSelection={source === "membersoft" && can("promo.approve") ? { selectedRowKeys: sel, onChange: (k) => setSel(k as string[]), getCheckboxProps: (p: any) => ({ disabled: p.status !== "draft" }) } : undefined}
          columns={[
          { title: tr("เลขที่"), dataIndex: "no", render: (v, p: any) => <><a onClick={() => setViewing(p.id)}>{v}</a>{p.source === "membersoft" && <div><Tag color={p.legacyActive ? "orange" : undefined}>{p.legacyActive ? tr("เปิดอยู่ใน MemberSoft") : tr("ยกจาก MemberSoft")}</Tag></div>}</> },
          { title: tr("ชื่อโปร"), dataIndex: "name", render: (v, p: any) => <>{v}<div style={{ fontSize: 12, color: "#888" }}>{describe(p)}</div></> },
          { title: tr("ช่วงเวลา"), render: (_, p: any) => (dayjs(p.endDate).year() >= 2099 ? tr("ตั้งแต่ {0} · ไม่มีวันหมด", day(p.startDate)) : `${day(p.startDate)} – ${day(p.endDate)}`) },
          { title: tr("ผู้ออกงบ"), render: (_, p: any) => (p.funders.length ? p.funders.map((f: any) => byId[f.supplierId]?.code || "?").join(", ") : <Typography.Text type="secondary">{tr("ร้าน")}</Typography.Text>) },
          { title: tr("สถานะ"), dataIndex: "status", render: (s) => <Tag color={STATUS[s]?.[1]}>{STATUS[s]?.[0]}</Tag> },
          { title: "", render: (_, p: any) => ["approved", "ended"].includes(p.status) && <Button size="small" icon={<BarChartOutlined />} onClick={() => setAnalysis(p.id)}>{tr("วิเคราะห์")}</Button> },
        ]} />
      </PageCard>

      <Drawer open={!!viewing} width="min(760px, 100vw)" onClose={() => setViewing(undefined)} title={d ? <Space>{d.no}<Tag color={STATUS[d.status]?.[1]}>{STATUS[d.status]?.[0]}</Tag>{d.version > 1 && <Tag>{tr("แก้ครั้งที่")}{" "}{d.version}</Tag>}</Space> : "…"}
        extra={d && (
          <Space wrap>
            {["approved", "ended"].includes(d.status) && <Button icon={<BarChartOutlined />} onClick={() => { setViewing(undefined); setAnalysis(d.id); }}>{tr("วิเคราะห์")}</Button>}
            {canEdit && d.status !== "ended" && <Button onClick={() => open(d)}>{tr("แก้")}</Button>}
            {canEdit && ["draft", "rejected"].includes(d.status) && <Button type="primary" onClick={() => act(d.id, "submit", tr("ส่งให้พี่แจ็คแล้ว"))}>{tr("ส่งอนุมัติ")}</Button>}
            {can("promo.approve") && ["pending", "draft"].includes(d.status) && <Button type="primary" onClick={() => act(d.id, "approve", tr("อนุมัติแล้ว"))}>{tr("อนุมัติ")}</Button>}
            {can("promo.approve") && d.status === "pending" && <Button danger onClick={() => ask(tr("ไม่อนุมัติโปร"), (reason) => act(d.id, "reject", tr("บันทึกแล้ว"), { reason }))}>{tr("ไม่อนุมัติ")}</Button>}
            {canEdit && d.status === "approved" && <Button danger onClick={() => ask(tr("จบโปรวันนี้ (เช่น ของแถมหมด)"), (reason) => act(d.id, "end", tr("จบโปรแล้ว"), { reason }))}>{tr("จบโปร")}</Button>}
          </Space>
        )}>
        {d && (
          <>
            {d.rejectReason && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={tr("ไม่อนุมัติ: {0}", d.rejectReason)} />}
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label={tr("ชื่อ")}>{d.name}</Descriptions.Item>
              <Descriptions.Item label={tr("เงื่อนไข")}>{describe(d)}</Descriptions.Item>
              <Descriptions.Item label={tr("ขอบเขต")}>{SCOPE[d.scopeType]}</Descriptions.Item>
              <Descriptions.Item label={tr("ช่วงเวลา")}>{day(d.startDate)} – {day(d.endDate)}</Descriptions.Item>
              <Descriptions.Item label={tr("ช่องทาง")}>{d.channels.length ? d.channels.join(", ") : tr("ทุกช่องทาง")}</Descriptions.Item>
              <Descriptions.Item label={tr("เพดานของแถม")}>{CAP[d.capType]}{d.capValue ? tr(" · {0} ชุด", d.capValue) : ""}</Descriptions.Item>
              <Descriptions.Item label={tr("ผู้ออกงบ")}>{d.funders.length ? d.funders.map((f: any, i: number) => <div key={i}>{byId[f.supplierId]?.name || f.supplierId} · {f.kind === "money" ? tr("ให้เป็นเงิน {0} บาท (แปลงเป็นของแถม)", money(f.money)) : tr("ให้เป็นของ")}{f.qty !== null && f.qty !== undefined ? tr(" · {0} ชุด", f.qty) : ""}{f.note ? ` · ${f.note}` : ""}</div>) : tr("ร้านออกเอง")}{d.claimable && <Tag color="blue" style={{ marginLeft: 4 }}>{tr("เคลมได้")}</Tag>}</Descriptions.Item>
              {d.budget && <Descriptions.Item label={tr("ของแถมจากบริษัท (ชุด)")}>{tr("ได้มา {0} · แจกไปแล้ว {1} · เหลือ {2}", d.budget.sets, d.budget.used ?? "?", d.budget.left ?? "?")}{d.budget.left === 0 && <Tag color="red" style={{ marginLeft: 6 }}>{tr("ของแถมหมด — จบโปร")}</Tag>}</Descriptions.Item>}
              {d.usage && <Descriptions.Item label={tr("ใช้ในบิลแล้ว")}>{tr("{0} บิล · {1} ชุด · ทุนของแถม {2} บาท", d.usage.bills, d.usage.sets, money(d.usage.freeCost))}{d.claimed?.lines ? tr(" · เบิกคืนแล้ว {0} รายการ ({1} บาท)", d.claimed.lines, money(d.claimed.value)) : ""}</Descriptions.Item>}
              {d.note && <Descriptions.Item label={tr("หมายเหตุ")}>{d.note}</Descriptions.Item>}
              <Descriptions.Item label={tr("สร้าง")}>{d.createdBy} · {dateTime(d.createdAt)}</Descriptions.Item>
              {d.approvedBy && <Descriptions.Item label={tr("อนุมัติ")}>{d.approvedBy} · {dateTime(d.approvedAt)}</Descriptions.Item>}
            </Descriptions>
            <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("ประวัติ")}</Typography.Title>
            <Timeline items={d.history.map((h: any) => ({ children: <><b>{h.action}</b> · {h.actor} · <Typography.Text type="secondary">{dateTime(h.at)}</Typography.Text>{h.detail?.reason && <div>{tr("เหตุผล:")}{" "}{h.detail.reason}</div>}</> }))} />
          </>
        )}
      </Drawer>

      <Modal title={editing?.id ? tr("แก้โปร {0}", editing.no) : tr("สร้างโปร")} open={!!editing} width={980} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setEditing(null)} destroyOnClose>
        {editing?.status === "approved" && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("โปรนี้อนุมัติแล้ว — แก้แล้วต้องให้พี่แจ็คอนุมัติใหม่")} />}
        <PromoForm form={form} />
      </Modal>

      {analysis && <Analysis id={analysis} onClose={() => setAnalysis(undefined)} />}
    </div>
  );
}
