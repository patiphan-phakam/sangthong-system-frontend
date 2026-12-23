"use client";
// แท็บ หน่วย & บาร์โค้ด: เพิ่ม/แก้หน่วย (ตัวคูณแก้ได้เฉพาะหน่วยที่ยังไม่ถูกใช้ในเอกสาร), ช่องทางขาย, บาร์โค้ดหลายอันต่อหน่วย, พิมพ์ป้าย
import { tr } from "@/app/lib/pif/i18n";
import { EditOutlined, LockOutlined, PlusOutlined, PrinterOutlined, StarFilled, StarOutlined, StopOutlined } from "@ant-design/icons";
import { Button, Checkbox, Col, Form, Input, InputNumber, Modal, Row, Select, Space, Switch, Table, Tag, Tooltip, Typography, message } from "antd";
import { useRef, useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { fmtQty, PRODUCT_STATUS, Ref, unitRule } from "@/app/lib/pif/master";

const KIND: Record<string, string> = { ean13: "EAN-13", ean8: "EAN-8", upca: "UPC-A", gs1_128: "GS1-128", gs1_datamatrix: "DataMatrix", qr: "QR", internal: tr("ภายใน"), other: tr("อื่น ๆ") };
const SOURCE: Record<string, string> = { supplier: tr("มากับสินค้า"), generated: tr("ระบบออกให้"), manual: tr("กรอกเอง"), membersoft: "Membersoft" };
const WEIGHT_FIELDS: [string, string][] = [
  ["netWeightG", tr("น้ำหนักสุทธิ (กรัม)")],
  ["grossWeightG", tr("น้ำหนักรวม (กรัม)")],
  ["volumeMl", tr("ปริมาตร (มล.)")],
  ["lengthCm", tr("ยาว (ซม.)")],
  ["widthCm", tr("กว้าง (ซม.)")],
  ["heightCm", tr("สูง (ซม.)")],
];

function askReason(title: string, onOk: (reason: string) => Promise<any>) {
  let reason = "";
  Modal.confirm({
    title,
    content: <Input.TextArea autoFocus rows={3} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />,
    okText: tr("ยืนยัน"),
    cancelText: tr("ยกเลิก"),
    onOk: async () => {
      if (!reason.trim()) {
        message.warning(tr("ใส่เหตุผลก่อน"));
        throw new Error("no reason");
      }
      await onOk(reason.trim());
    },
  });
}

// canWeight = สิทธิ์ unit_weight.manage (เช่น คลัง) — ไม่มี canEdit ก็แก้ได้เฉพาะน้ำหนัก/ขนาด
export function UnitsTab({ product, refs, canEdit, canWeight, canBarcode, onChanged }: { product: any; refs: Record<string, Ref[]>; canEdit: boolean; canWeight?: boolean; canBarcode: boolean; onChanged: (p?: any) => void }) {
  const api = usePif();
  const units: any[] = product.units || [];
  const channels = refs["sales-channel"] || [];
  const [editing, setEditing] = useState<any | "new" | null>(null);
  const [form] = Form.useForm();
  const [bcFor, setBcFor] = useState<any>(null);
  const [bcCode, setBcCode] = useState("");
  const bcInput = useRef<any>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [copies, setCopies] = useState<Record<string, number>>({});

  const openUnit = (u: any | "new") => {
    setEditing(u);
    form.resetFields();
    if (u === "new") form.setFieldsValue({ channels: channels.map((c) => c.code), canSell: true, canPurchase: true, canReceive: true });
    else
      form.setFieldsValue({
        ...Object.fromEntries(WEIGHT_FIELDS.map(([k]) => [k, u[k] === null ? null : Number(u[k])])),
        label: u.label || "",
        contains: u.containsUnitId,
        containsQty: u.containsQty === null ? null : Number(u.containsQty),
        canSell: u.canSell,
        canPurchase: u.canPurchase,
        canReceive: u.canReceive,
        status: u.status,
        channels: (u.channels || []).filter((c: any) => c.canSell).map((c: any) => c.salesChannel?.code),
      });
  };

  const saveUnit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const chans = channels.map((c) => ({ channel: c.code, canSell: (v.channels || []).includes(c.code), visible: (v.channels || []).includes(c.code) }));
    const extras = Object.fromEntries(WEIGHT_FIELDS.map(([k]) => [k, v[k] ?? null]));
    let r: any;
    if (weightOnly) {
      r = await run(api.master.patch(`/units/${editing.id}`, { version: editing.version, ...extras }), tr("บันทึกแล้ว"));
    } else if (editing === "new") {
      r = await run(api.master.post(`/products/${product.id}/units`, { uom: v.uom, contains: v.contains, containsQty: v.containsQty, ...extras, label: v.label || null, canSell: v.canSell, canPurchase: v.canPurchase, canReceive: v.canReceive, barcodes: (v.barcodes || []).filter(Boolean), channels: chans }), tr("เพิ่มหน่วยแล้ว"));
    } else {
      const body: any = { version: editing.version, ...extras, label: v.label || null, canSell: v.canSell, canPurchase: v.canPurchase, canReceive: v.canReceive, status: v.status, channels: chans };
      if (!editing.isBase && !editing.locked && (Number(v.containsQty) !== Number(editing.containsQty) || v.contains !== editing.containsUnitId)) {
        body.containsQty = v.containsQty;
        body.contains = v.contains;
      }
      r = await run(api.master.patch(`/units/${editing.id}`, body), tr("บันทึกแล้ว"));
    }
    if (r) {
      setEditing(null);
      onChanged(r);
    }
  };

  const addBarcode = async (generate: boolean) => {
    if (!generate && !bcCode.trim()) return message.warning(tr("ยิงหรือพิมพ์บาร์โค้ด"));
    const r = await run(api.master.post(`/units/${bcFor.id}/barcodes`, generate ? {} : { code: bcCode.trim() }), generate ? tr("ออกบาร์โค้ดภายในแล้ว") : tr("เพิ่มบาร์โค้ดแล้ว"));
    if (r) {
      setBcFor(null);
      setBcCode("");
      onChanged();
    }
  };
  const setPrimary = async (b: any) => (await run(api.master.patch(`/barcodes/${b.id}`, { isPrimary: true }), tr("ตั้งเป็นบาร์โค้ดหลักแล้ว"))) && onChanged();
  const deactivate = (b: any) => askReason(tr("ปิดบาร์โค้ด {0}", b.code), async (reason) => (await run(api.master.patch(`/barcodes/${b.id}`, { active: false, reason }), tr("ปิดแล้ว"))) && onChanged());

  const print = async () => {
    const items = Object.entries(copies).filter(([, n]) => n > 0).map(([unitId, n]) => ({ unitId, copies: n }));
    if (!items.length) return message.warning(tr("ใส่จำนวนป้ายอย่างน้อย 1 หน่วย"));
    const r = await run(api.master.post("/barcodes/labels", { items }));
    if (!r) return;
    sessionStorage.setItem("master.labels", JSON.stringify(r));
    window.open("/print/labels", "_blank");
    setPrintOpen(false);
    onChanged();
  };

  const parentOpts = (self?: any) => units.filter((u) => u.id !== self?.id && u.status === "active").map((u) => ({ value: u.id, label: `${u.uom?.nameTh} (×${fmtQty(u.factorToBase)})` }));
  const locked = editing && editing !== "new" && (editing.locked || editing.isBase);
  const weightOnly = !canEdit && !!canWeight && editing && editing !== "new";
  const unitName = (u: any) => u?.label || u?.uom?.nameTh || "";

  return (
    <div>
      <Space style={{ marginBottom: 12 }}>
        {canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => openUnit("new")}>{tr("เพิ่มหน่วย")}</Button>}
        {canBarcode && <Button icon={<PrinterOutlined />} onClick={() => { setCopies(Object.fromEntries(units.filter((u) => u.status === "active").map((u) => [u.id, u.isBase ? 1 : 0]))); setPrintOpen(true); }}>{tr("พิมพ์ป้ายบาร์โค้ด")}</Button>}
      </Space>
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        pagination={false}
        dataSource={units}
        expandable={{ defaultExpandAllRows: true, expandedRowRender: (u: any) => (
          <div>
            {(u.barcodes || []).map((b: any) => (
              <Space key={b.id} style={{ marginRight: 16, marginBottom: 6 }}>
                <Tooltip title={b.isPrimary ? tr("บาร์โค้ดหลัก (ใช้พิมพ์ป้าย)") : tr("ตั้งเป็นบาร์โค้ดหลัก")}>
                  {b.isPrimary ? <StarFilled style={{ color: "#faad14" }} /> : canBarcode ? <StarOutlined style={{ cursor: "pointer" }} onClick={() => setPrimary(b)} /> : <StarOutlined />}
                </Tooltip>
                <Typography.Text code copyable>{b.code}</Typography.Text>
                <Tag>{KIND[b.kind] || b.kind}</Tag>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>{SOURCE[b.source] || b.source}{b.lastPrintedAt ? ` · ${tr("พิมพ์ล่าสุด")} ${dateTime(b.lastPrintedAt)}` : ""}</Typography.Text>
                {canBarcode && <Tooltip title={tr("ปิดบาร์โค้ด")}><Button size="small" type="text" danger icon={<StopOutlined />} onClick={() => deactivate(b)} /></Tooltip>}
              </Space>
            ))}
            {!(u.barcodes || []).length && <Typography.Text type="secondary">{tr("ยังไม่มีบาร์โค้ด")} </Typography.Text>}
            {canBarcode && <Button size="small" icon={<PlusOutlined />} onClick={() => { setBcFor(u); setBcCode(""); }}>{tr("เพิ่มบาร์โค้ด")}</Button>}
          </div>
        ) }}
        columns={[
          { title: tr("หน่วย"), render: (_, u: any) => <Space>{u.label ? <Tooltip title={tr("หน่วย {0}", u.uom?.nameTh)}>{u.label}</Tooltip> : u.uom?.nameTh}{u.locked && <Tooltip title={tr("ใช้ในเอกสารแล้ว — แก้ตัวคูณไม่ได้")}><LockOutlined /></Tooltip>}</Space> },
          { title: tr("บรรจุ"), render: (_, u: any) => unitRule(u, units) },
          { title: tr("= หน่วยฐาน"), align: "right", render: (_, u: any) => fmtQty(u.factorToBase) },
          { title: tr("น้ำหนักสุทธิ / รวม (ก.)"), align: "right", render: (_, u: any) => `${u.netWeightG == null ? "-" : fmtQty(u.netWeightG)} / ${u.grossWeightG == null ? "-" : fmtQty(u.grossWeightG)}` },
          { title: tr("ซื้อ/รับ/ขาย"), render: (_, u: any) => <Space size={2}>{u.canPurchase && <Tag>{tr("ซื้อ")}</Tag>}{u.canReceive && <Tag>{tr("รับ")}</Tag>}{u.canSell && <Tag color="green">{tr("ขาย")}</Tag>}</Space> },
          { title: tr("ช่องทางขาย"), render: (_, u: any) => (u.channels || []).filter((c: any) => c.canSell).map((c: any) => <Tag key={c.salesChannel?.code} color="cyan">{c.salesChannel?.name || c.salesChannel?.code}</Tag>) },
          { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={PRODUCT_STATUS[v]?.color}>{PRODUCT_STATUS[v]?.label || v}</Tag> },
          { title: "", width: 50, render: (_, u: any) => (canEdit || canWeight) && <Tooltip title={canEdit ? "" : tr("แก้น้ำหนัก/ขนาด")}><Button size="small" icon={<EditOutlined />} onClick={() => openUnit(u)} /></Tooltip> },
        ]}
      />

      <Modal title={editing === "new" ? tr("เพิ่มหน่วย") : weightOnly ? tr("น้ำหนัก/ขนาด — {0}", unitName(editing)) : tr("แก้หน่วย {0}", unitName(editing))} open={!!editing} width={720} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={saveUnit} onCancel={() => setEditing(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={8}>
            {weightOnly ? null : <>
            {editing === "new" && (
              <Col span={8}>
                <Form.Item name="uom" label={tr("หน่วย")} rules={[{ required: true, message: tr("เลือกหน่วย") }]}>
                  <Select showSearch optionFilterProp="label" options={(refs.uom || []).filter((x) => !units.some((u) => u.uom?.code === x.code)).map((x) => ({ value: x.code, label: `${x.nameTh} (${x.code})` }))} />
                </Form.Item>
              </Col>
            )}
            {!(editing !== "new" && editing?.isBase) && (
              <>
                <Col span={8}><Form.Item name="contains" label={tr("บรรจุหน่วย")} rules={[{ required: true, message: tr("เลือกหน่วยที่บรรจุ") }]}><Select disabled={!!locked} options={parentOpts(editing === "new" ? null : editing)} /></Form.Item></Col>
                <Col span={8}><Form.Item name="containsQty" label={tr("จำนวน")} rules={[{ required: true, message: tr("ใส่จำนวน") }]}><InputNumber min={0} style={{ width: "100%" }} disabled={!!locked} /></Form.Item></Col>
              </>
            )}
            <Col span={editing === "new" ? 24 : 8}><Form.Item name="label" label={tr("ชื่อเรียกเฉพาะสินค้านี้")} extra={tr("เช่น ลังใหญ่ 24 โหล — ว่าง = ใช้ชื่อหน่วย")}><Input maxLength={60} allowClear /></Form.Item></Col>
            </>}
            {!weightOnly && editing !== "new" && editing?.locked && <Col span={24}><Typography.Paragraph type="warning">{tr("หน่วยนี้ถูกใช้ในเอกสารแล้ว เปลี่ยนตัวคูณไม่ได้ — ถ้าขนาดบรรจุเปลี่ยน ให้พักหน่วยนี้แล้วเพิ่มหน่วยใหม่")}</Typography.Paragraph></Col>}
            {WEIGHT_FIELDS.map(([k, label]) => (
              <Col span={8} key={k}><Form.Item name={k} label={label}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
            ))}
            {!weightOnly && <>
            <Col span={6}><Form.Item name="canPurchase" label={tr("ใช้สั่งซื้อ")} valuePropName="checked"><Switch /></Form.Item></Col>
            <Col span={6}><Form.Item name="canReceive" label={tr("ใช้รับของ")} valuePropName="checked"><Switch /></Form.Item></Col>
            <Col span={6}><Form.Item name="canSell" label={tr("ใช้ขาย")} valuePropName="checked"><Switch /></Form.Item></Col>
            {editing !== "new" && <Col span={6}><Form.Item name="status" label={tr("สถานะ")}><Select options={Object.entries(PRODUCT_STATUS).map(([k, s]) => ({ value: k, label: s.label }))} /></Form.Item></Col>}
            <Col span={24}><Form.Item name="channels" label={tr("ขายในช่องทาง")}><Checkbox.Group options={channels.map((c) => ({ value: c.code, label: c.name || c.code }))} /></Form.Item></Col>
            </>}
            {editing === "new" && <Col span={24}><Form.Item name="barcodes" label={tr("บาร์โค้ดจากสินค้า")} extra={tr("ว่าง = ระบบออกบาร์โค้ดภายในให้")}><Select mode="tags" open={false} tokenSeparators={[",", " "]} /></Form.Item></Col>}
          </Row>
        </Form>
      </Modal>

      <Modal title={tr("เพิ่มบาร์โค้ด — {0}", unitName(bcFor))} open={!!bcFor} onCancel={() => setBcFor(null)} footer={null} destroyOnClose afterOpenChange={(o) => o && bcInput.current?.focus()}>
        <Space direction="vertical" style={{ width: "100%" }}>
          <Input ref={bcInput} placeholder={tr("ยิง / พิมพ์บาร์โค้ด แล้วกด Enter")} value={bcCode} onChange={(e) => setBcCode(e.target.value)} onPressEnter={() => addBarcode(false)} />
          <Typography.Text type="secondary">{tr("ยิงตอนแป้นภาษาไทยได้ ระบบแปลงเป็นตัวเลขให้ · บาร์โค้ด 8/12/13/14 หลักตรวจเลขท้ายให้")}</Typography.Text>
          <Space>
            <Button type="primary" onClick={() => addBarcode(false)}>{tr("เพิ่ม")}</Button>
            <Button onClick={() => addBarcode(true)}>{tr("ไม่มีบาร์โค้ด — ให้ระบบออกให้")}</Button>
          </Space>
        </Space>
      </Modal>

      <Modal title={tr("พิมพ์ป้ายบาร์โค้ด")} open={printOpen} okText={tr("พิมพ์")} cancelText={tr("ยกเลิก")} onOk={print} onCancel={() => setPrintOpen(false)}>
        <Typography.Paragraph type="secondary">{tr("ใช้บาร์โค้ดหลักของแต่ละหน่วย — หน่วยที่ยังไม่มี ระบบออกให้ก่อนพิมพ์")}</Typography.Paragraph>
        {units.filter((u) => u.status === "active").map((u) => (
          <Row key={u.id} align="middle" style={{ marginBottom: 8 }}>
            <Col span={10}>{u.uom?.nameTh}</Col>
            <Col span={8}><Typography.Text type="secondary">{u.barcodes?.find((b: any) => b.isPrimary)?.code || tr("(ออกให้ใหม่)")}</Typography.Text></Col>
            <Col span={6}><InputNumber min={0} max={1000} value={copies[u.id] || 0} onChange={(n) => setCopies({ ...copies, [u.id]: Number(n) || 0 })} addonAfter={tr("ป้าย")} /></Col>
          </Row>
        ))}
      </Modal>
    </div>
  );
}
