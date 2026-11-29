"use client";
// โปรโมชั่นของแถม ฝั่งขาย (spec sales-promo v0.4) — ทีมโปรสร้าง/แก้ → พี่แจ็คอนุมัติ; ใช้ในรายงานยอดขายและวิเคราะห์โปร
// ยังไม่แถมในบิลจริง/ยังไม่มีใบเบิกของแถมคืน — รอระบบเปิดบิลของเรา (spec ข้อ 4, 5)
import { BarChartOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Form, Input, InputNumber, Modal, Radio, Row, Segmented, Select, Space, Statistic, Switch, Table, Tag, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { monthLabel, MonthBars } from "@/app/lib/pif/month-bars";
import { PageCard } from "@/app/lib/pif/page-card";
import { ProductMultiPicker, ProductPicker, SupplierSelect, useProductNames, useProductUnits, useSuppliers } from "@/app/lib/pif/pickers";

const STATUS: Record<string, [string, string]> = { draft: ["ร่าง", "default"], pending: ["รอพี่แจ็คอนุมัติ", "orange"], approved: ["อนุมัติแล้ว", "green"], rejected: ["ไม่อนุมัติ", "red"], ended: ["จบแล้ว", "default"] };
const SCOPE: Record<string, string> = { products: "สินค้าที่เลือก", supplier: "สินค้าทั้งบริษัท", department: "สินค้าทั้งแผนก", any: "สินค้าอะไรก็ได้ในร้าน" };
const CAP: Record<string, string> = { none: "ไม่จำกัด", bill: "ต่อบิล", customer: "ต่อร้านลูกค้า ตลอดโปร", total: "รวมทั้งโปร (ของแถมหมด = จบโปร)" };
const CHANNELS = ["หน้าร้าน", "เว็บ", "สายส่ง", "ขนส่งเอกชน", "ลูกค้าเครดิต"];
const VERDICT_COLOR: Record<string, string> = { go: "green", stop: "red", watch: "gold", too_early: "default" };

function FreeItemRow({ name, remove }: { name: number; remove: () => void }) {
  const proId = Form.useWatch(["freeItems", name, "proId"]);
  const units = useProductUnits(proId);
  const form = Form.useFormInstance();
  return (
    <Space wrap align="start">
      <Form.Item name={[name, "proId"]} rules={[{ required: true, message: "เลือกของแถม" }]} style={{ width: 300, marginBottom: 8 }}><ProductPicker /></Form.Item>
      <Form.Item name={[name, "qty"]} rules={[{ required: true, message: "จำนวน" }]} style={{ marginBottom: 8 }}><InputNumber min={0.001} placeholder="จำนวน" /></Form.Item>
      <Form.Item name={[name, "unitName"]} rules={[{ required: true, message: "หน่วย" }]} style={{ width: 130, marginBottom: 8 }}>
        <Select placeholder="หน่วย" options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))}
          onChange={(v) => form.setFieldValue(["freeItems", name, "unitNum"], units.find((u) => u.unitName === v)?.unitNum || 1)} />
      </Form.Item>
      <Form.Item name={[name, "unitNum"]} hidden><InputNumber /></Form.Item>
      <Form.Item name={[name, "altProId"]} style={{ width: 260, marginBottom: 8 }} tooltip="ของแถมหมด → แถมตัวนี้แทน (จำนวน/หน่วยเท่าเดิม)"><ProductPicker placeholder="ตัวสำรอง (ถ้าของแถมหมด)" /></Form.Item>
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
      <Form.Item name="name" label="ชื่อโปร" rules={[{ required: true, message: "ใส่ชื่อโปร" }]}><Input placeholder="เช่น ซื้อ 10 แถม 1 พาราเซตามอล" /></Form.Item>
      <Form.Item name="scopeType" label="ซื้ออะไร"><Segmented options={Object.entries(SCOPE).map(([value, label]) => ({ value, label }))} /></Form.Item>
      {scopeType === "products" && <Form.Item name="scopeIds" label="สินค้าในโปร (หลายตัวนับรวมกัน)" rules={[{ required: true, message: "เลือกสินค้า" }]}><ProductMultiPicker /></Form.Item>}
      {(scopeType === "supplier" || scopeType === "department") && (
        <Space wrap>
          <Form.Item name="scopeSupplier" label="บริษัท" rules={[{ required: true, message: "เลือกบริษัท" }]} style={{ width: 340 }}><SupplierSelect activeOnly={false} /></Form.Item>
          {scopeType === "department" && (
            <Form.Item name="scopeDepartment" label="แผนก" rules={[{ required: true, message: "เลือกแผนก" }]} style={{ width: 260 }}>
              <Select options={(byId[scopeSupplier]?.departments || []).map((d) => ({ value: d.id, label: d.name }))} />
            </Form.Item>
          )}
        </Space>
      )}
      <Space wrap align="end">
        <Form.Item name="countBy" label="นับแบบ"><Radio.Group optionType="button" options={[{ value: "qty", label: "จำนวน" }, { value: "amount", label: "ยอดเงิน (หลังหักส่วนลด)" }]} /></Form.Item>
        <Form.Item name="minValue" label={countBy === "amount" ? "ซื้อครบ (บาท)" : "ซื้อครบ (จำนวน)"} rules={[{ required: true, message: "ใส่ขั้นต่ำ" }]}><InputNumber min={0.01} style={{ width: 140 }} /></Form.Item>
        {countBy === "qty" && (
          <Form.Item name="unitName" label="หน่วยที่นับ" tooltip="สินค้าหลายตัว → นับเป็นหน่วยย่อย">
            {units.length ? <Select style={{ width: 140 }} allowClear options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))} onChange={(v) => form.setFieldValue("unitNum", units.find((u) => u.unitName === v)?.unitNum || 1)} /> : <Input style={{ width: 140 }} placeholder="หน่วยย่อย" />}
          </Form.Item>
        )}
        <Form.Item name="unitNum" hidden><InputNumber /></Form.Item>
        <Form.Item name="repeat" label="แถมซ้ำทุกครั้งที่ครบ" valuePropName="checked"><Switch /></Form.Item>
      </Space>
      <Form.Item name="rewardType" label="ได้รับ"><Radio.Group optionType="button" options={[{ value: "free", label: "ของแถม" }, { value: "discount", label: "ลดเงิน (บาท)" }]} /></Form.Item>
      {rewardType === "discount" ? (
        <Form.Item name="discountAmt" label="ลด (บาท)" rules={[{ required: true, message: "ใส่จำนวนเงิน" }]}><InputNumber min={0.01} /></Form.Item>
      ) : (
        <Form.List name="freeItems">
          {(fields, { add, remove }) => (
            <Card size="small" title="ของแถม (หลายรายการได้)" style={{ marginBottom: 12 }} extra={<Button size="small" icon={<PlusOutlined />} onClick={() => add({ qty: 1 })}>เพิ่ม</Button>}>
              {fields.map((f) => <FreeItemRow key={f.key} name={f.name} remove={() => remove(f.name)} />)}
            </Card>
          )}
        </Form.List>
      )}
      <Space wrap>
        <Form.Item name="dates" label="ช่วงเวลา" rules={[{ required: true, message: "เลือกวันเริ่ม–สิ้นสุด" }]}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item>
        <Form.Item name="capType" label="เพดานของแถม (ชุด)"><Select style={{ width: 260 }} options={Object.entries(CAP).map(([value, label]) => ({ value, label }))} /></Form.Item>
        {capType && capType !== "none" && <Form.Item name="capValue" label="กี่ชุด" rules={[{ required: true, message: "ใส่จำนวนชุด" }]}><InputNumber min={1} /></Form.Item>}
      </Space>
      <Form.Item name="channels" label="ช่องทาง (ไม่เลือก = ทุกช่องทาง)"><Checkbox.Group options={CHANNELS} /></Form.Item>
      <Form.List name="funders">
        {(fields, { add, remove }) => (
          <Card size="small" title="บริษัทออกงบ / ให้ของแถม (ไม่ใส่ = ร้านออกเอง)" style={{ marginBottom: 12 }} extra={<Button size="small" icon={<PlusOutlined />} onClick={() => add({ kind: "goods" })}>เพิ่มบริษัท</Button>}>
            {fields.map((f) => (
              <Space key={f.key} wrap align="start">
                <Form.Item name={[f.name, "supplierId"]} rules={[{ required: true, message: "เลือกบริษัท" }]} style={{ width: 300, marginBottom: 8 }}><SupplierSelect activeOnly={false} /></Form.Item>
                <Form.Item name={[f.name, "kind"]} style={{ marginBottom: 8 }}><Radio.Group optionType="button" options={[{ value: "goods", label: "ให้เป็นของ" }, { value: "money", label: "ให้เป็นเงิน" }]} /></Form.Item>
                <Form.Item name={[f.name, "qty"]} style={{ marginBottom: 8 }} tooltip="ของแถมที่ได้มา (ชุด) — หมดแล้วจบโปร"><InputNumber min={0} placeholder="จำนวนของแถม" /></Form.Item>
                {funders[f.name]?.kind === "money" && <Form.Item name={[f.name, "money"]} rules={[{ required: true, message: "ใส่เงิน" }]} style={{ marginBottom: 8 }}><InputNumber min={0} placeholder="เงิน (บาท)" /></Form.Item>}
                <Form.Item name={[f.name, "note"]} style={{ width: 220, marginBottom: 8 }}><Input placeholder="เงื่อนไขของบริษัท" /></Form.Item>
                <Button icon={<DeleteOutlined />} onClick={() => remove(f.name)} />
              </Space>
            ))}
            {funders.length > 0 && <Form.Item name="claimable" valuePropName="checked" style={{ marginBottom: 0 }}><Checkbox>เคลมต้นทุนของแถมคืนจากบริษัทได้</Checkbox></Form.Item>}
          </Card>
        )}
      </Form.List>
      <Form.Item name="note" label="หมายเหตุ"><Input.TextArea rows={2} /></Form.Item>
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
    <Drawer open width="min(900px, 100vw)" title={a ? `วิเคราะห์โปร · ${a.promo.name}` : "วิเคราะห์โปร"} onClose={onClose}>
      {a && (
        <>
          <Space style={{ marginBottom: 12 }} wrap>
            <Tag color={VERDICT_COLOR[a.verdict]} style={{ fontSize: 16, padding: "4px 12px" }}>{a.verdictLabel}</Tag>
            <Typography.Text type="secondary">เกณฑ์ยอดโต ≥ {a.threshold}% · เทียบค่าเฉลี่ย {a.baselineMonths.length} เดือนก่อนเริ่มโปร · สินค้าในโปร {a.products ?? "ทุกสินค้า"}</Typography.Text>
          </Space>
          <Row gutter={12} style={{ marginBottom: 12 }}>
            <Col span={6}><Card size="small"><Statistic title="เฉลี่ยก่อนโปร / เดือน" value={a.baselineAvg} precision={0} /></Card></Col>
            <Col span={6}><Card size="small"><Statistic title="เฉลี่ยช่วงโปร / เดือน" value={a.duringAvg ?? "-"} precision={0} /></Card></Col>
            <Col span={6}><Card size="small"><Statistic title="ยอดโต" value={a.growthPct ?? "-"} precision={1} suffix={a.growthPct !== null ? "%" : ""} valueStyle={{ color: (a.growthPct ?? 0) >= a.threshold ? "#389e0d" : (a.growthPct ?? 0) <= 0 ? "#cf1322" : undefined }} /></Card></Col>
            <Col span={6}><Card size="small"><Statistic title="ยอดขายเพิ่ม (บาท)" value={a.extraSales ?? "-"} precision={0} /></Card></Col>
          </Row>
          <MonthBars data={a.series.map((s: any) => ({ month: s.month, total: s.amount, tone: s.phase, tip: `ปีก่อน ${money(s.lastYear)}${s.complete ? "" : " · เดือนยังไม่จบ"}` }))} line={{ value: a.baselineAvg, label: "เฉลี่ยก่อนโปร" }} />
          <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
            เขียว = ก่อนโปร · ส้ม = ช่วงโปร · เทา = หลังจบโปร (ดูยอดตกเพราะลูกค้าตุนของ){a.afterDropPct !== null ? ` — หลังจบโปรเทียบก่อนโปร ${a.afterDropPct > 0 ? "+" : ""}${a.afterDropPct}%` : ""}
          </Typography.Paragraph>
          <Table rowKey="month" size="small" pagination={false} dataSource={a.series} columns={[
            { title: "เดือน", dataIndex: "month", render: (m, s: any) => <>{monthLabel(m)} {s.phase === "during" && <Tag color="orange">โปร</Tag>}{!s.complete && <Tag>ยังไม่จบเดือน</Tag>}</> },
            { title: "ยอดขาย (บาท)", dataIndex: "amount", align: "right", render: money },
            { title: "เทียบเฉลี่ยก่อนโปร", align: "right", render: (_, s: any) => (a.baselineAvg ? `${(((s.amount - a.baselineAvg) / a.baselineAvg) * 100).toFixed(1)}%` : "-") },
            { title: "เดือนเดียวกันปีก่อน", dataIndex: "lastYear", align: "right", render: money },
          ]} />
          <Alert style={{ marginTop: 12 }} type="info" showIcon message="กำไรเพิ่ม ต้นทุนของแถม และกำไรสุทธิจากโปร ยังคิดไม่ได้" description="ต้องรู้ว่าบิลไหนได้โปรและแถมไปจริงเท่าไร — คิดได้เมื่อมีระบบเปิดบิลของเรา ตอนนี้ใช้ยอดขายรวมรายเดือนของสินค้าในโปร" />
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
  const list = useLoad<any[]>(() => (api.ready ? api.purchasing.get("/promotions", { params: { status: status || undefined } }) : null), [api, status]);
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
    const r = editing.id ? await run(api.purchasing.put(`/promotions/${editing.id}`, body), editing.status === "approved" ? "บันทึกแล้ว — รอพี่แจ็คอนุมัติใหม่" : "บันทึกแล้ว") : await run(api.purchasing.post("/promotions", body), "สร้างร่างโปรแล้ว");
    if (r) { setEditing(null); list.reload(); detail.reload(); }
  };
  const act = async (id: string, path: string, ok: string, body?: any) => { if (await run(api.purchasing.post(`/promotions/${id}/${path}`, body), ok)) { list.reload(); detail.reload(); } };
  const ask = (title: string, fn: (reason: string) => any) => {
    let reason = "";
    Modal.confirm({ title, content: <Input.TextArea rows={3} placeholder="เหตุผล (บังคับ)" onChange={(e) => (reason = e.target.value)} />, okText: "ยืนยัน", cancelText: "ยกเลิก", onOk: async () => { if (!reason.trim()) throw new Error(); await fn(reason.trim()); } });
  };
  const describe = (p: any) => {
    const scope = p.scopeType === "products" ? p.scopeIds.map((x: string) => names[x] || x).join(", ") : p.scopeType === "supplier" ? byId[p.scopeIds[0]]?.name : p.scopeType === "department" ? byId[Object.keys(byId).find((k) => byId[k].departments.some((d) => d.id === p.scopeIds[0])) || ""]?.departments.find((d) => d.id === p.scopeIds[0])?.name : "สินค้าอะไรก็ได้";
    const reward = p.rewardType === "discount" ? `ลด ${money(p.discountAmt)} บาท` : `แถม ${p.freeItems.map((f: any) => `${names[f.proId] || f.proId} ${f.qty} ${f.unitName}`).join(" + ")}`;
    return `ซื้อ ${scope || "-"} ครบ ${p.countBy === "amount" ? `${money(p.minValue)} บาท` : `${Number(p.minValue)} ${p.unitName || "หน่วย"}`} ${reward}${p.repeat ? " (แถมซ้ำ)" : ""}`;
  };
  const d = detail.data;

  return (
    <div>
      <PageCard title="โปรโมชั่นของแถม" extra={canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => open()}>สร้างโปร</Button>}>
        <Alert style={{ marginBottom: 12 }} type="info" showIcon message="ตอนนี้ใช้ในรายงานยอดขายและวิเคราะห์โปร — การแถมในบิลจริงและใบเบิกของแถมคืนจากบริษัท จะทำได้เมื่อมีระบบเปิดบิลของเรา (โปรเดิมยังอยู่ใน MemberSoft/หน้าเว็บ)" />
        <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "", label: "ทั้งหมด" }, ...Object.entries(STATUS).map(([value, [label]]) => ({ value, label }))]} style={{ marginBottom: 12 }} />
        <Table rowKey="id" loading={list.loading} dataSource={list.data || []} scroll={{ x: 900 }} columns={[
          { title: "เลขที่", dataIndex: "no", render: (v, p: any) => <a onClick={() => setViewing(p.id)}>{v}</a> },
          { title: "ชื่อโปร", dataIndex: "name", render: (v, p: any) => <>{v}<div style={{ fontSize: 12, color: "#888" }}>{describe(p)}</div></> },
          { title: "ช่วงเวลา", render: (_, p: any) => `${day(p.startDate)} – ${day(p.endDate)}` },
          { title: "ผู้ออกงบ", render: (_, p: any) => (p.funders.length ? p.funders.map((f: any) => byId[f.supplierId]?.code || "?").join(", ") : <Typography.Text type="secondary">ร้าน</Typography.Text>) },
          { title: "สถานะ", dataIndex: "status", render: (s) => <Tag color={STATUS[s]?.[1]}>{STATUS[s]?.[0]}</Tag> },
          { title: "", render: (_, p: any) => ["approved", "ended"].includes(p.status) && <Button size="small" icon={<BarChartOutlined />} onClick={() => setAnalysis(p.id)}>วิเคราะห์</Button> },
        ]} />
      </PageCard>

      <Drawer open={!!viewing} width="min(760px, 100vw)" onClose={() => setViewing(undefined)} title={d ? <Space>{d.no}<Tag color={STATUS[d.status]?.[1]}>{STATUS[d.status]?.[0]}</Tag>{d.version > 1 && <Tag>แก้ครั้งที่ {d.version}</Tag>}</Space> : "…"}
        extra={d && (
          <Space wrap>
            {["approved", "ended"].includes(d.status) && <Button icon={<BarChartOutlined />} onClick={() => { setViewing(undefined); setAnalysis(d.id); }}>วิเคราะห์</Button>}
            {canEdit && d.status !== "ended" && <Button onClick={() => open(d)}>แก้</Button>}
            {canEdit && ["draft", "rejected"].includes(d.status) && <Button type="primary" onClick={() => act(d.id, "submit", "ส่งให้พี่แจ็คแล้ว")}>ส่งอนุมัติ</Button>}
            {can("promo.approve") && ["pending", "draft"].includes(d.status) && <Button type="primary" onClick={() => act(d.id, "approve", "อนุมัติแล้ว")}>อนุมัติ</Button>}
            {can("promo.approve") && d.status === "pending" && <Button danger onClick={() => ask("ไม่อนุมัติโปร", (reason) => act(d.id, "reject", "บันทึกแล้ว", { reason }))}>ไม่อนุมัติ</Button>}
            {canEdit && d.status === "approved" && <Button danger onClick={() => ask("จบโปรวันนี้ (เช่น ของแถมหมด)", (reason) => act(d.id, "end", "จบโปรแล้ว", { reason }))}>จบโปร</Button>}
          </Space>
        )}>
        {d && (
          <>
            {d.rejectReason && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={`ไม่อนุมัติ: ${d.rejectReason}`} />}
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label="ชื่อ">{d.name}</Descriptions.Item>
              <Descriptions.Item label="เงื่อนไข">{describe(d)}</Descriptions.Item>
              <Descriptions.Item label="ขอบเขต">{SCOPE[d.scopeType]}</Descriptions.Item>
              <Descriptions.Item label="ช่วงเวลา">{day(d.startDate)} – {day(d.endDate)}</Descriptions.Item>
              <Descriptions.Item label="ช่องทาง">{d.channels.length ? d.channels.join(", ") : "ทุกช่องทาง"}</Descriptions.Item>
              <Descriptions.Item label="เพดานของแถม">{CAP[d.capType]}{d.capValue ? ` · ${d.capValue} ชุด` : ""}</Descriptions.Item>
              <Descriptions.Item label="ผู้ออกงบ">{d.funders.length ? d.funders.map((f: any, i: number) => <div key={i}>{byId[f.supplierId]?.name || f.supplierId} · {f.kind === "money" ? `ให้เป็นเงิน ${money(f.money)} บาท (แปลงเป็นของแถม)` : "ให้เป็นของ"}{f.qty !== null && f.qty !== undefined ? ` · ${f.qty} ชุด` : ""}{f.note ? ` · ${f.note}` : ""}</div>) : "ร้านออกเอง"}{d.claimable && <Tag color="blue" style={{ marginLeft: 4 }}>เคลมได้</Tag>}</Descriptions.Item>
              {d.note && <Descriptions.Item label="หมายเหตุ">{d.note}</Descriptions.Item>}
              <Descriptions.Item label="สร้าง">{d.createdBy} · {dateTime(d.createdAt)}</Descriptions.Item>
              {d.approvedBy && <Descriptions.Item label="อนุมัติ">{d.approvedBy} · {dateTime(d.approvedAt)}</Descriptions.Item>}
            </Descriptions>
            <Typography.Title level={5} style={{ marginTop: 16 }}>ประวัติ</Typography.Title>
            <Timeline items={d.history.map((h: any) => ({ children: <><b>{h.action}</b> · {h.actor} · <Typography.Text type="secondary">{dateTime(h.at)}</Typography.Text>{h.detail?.reason && <div>เหตุผล: {h.detail.reason}</div>}</> }))} />
          </>
        )}
      </Drawer>

      <Modal title={editing?.id ? `แก้โปร ${editing.no}` : "สร้างโปร"} open={!!editing} width={980} okText="บันทึก" cancelText="ยกเลิก" onOk={save} onCancel={() => setEditing(null)} destroyOnClose>
        {editing?.status === "approved" && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="โปรนี้อนุมัติแล้ว — แก้แล้วต้องให้พี่แจ็คอนุมัติใหม่" />}
        <PromoForm form={form} />
      </Modal>

      {analysis && <Analysis id={analysis} onClose={() => setAnalysis(undefined)} />}
    </div>
  );
}
