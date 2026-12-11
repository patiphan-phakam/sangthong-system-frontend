"use client";
// ตั้งค่าหน้าจุดสั่งซื้อ: ให้พอขายกี่เดือน · ระดับเตือนสต๊อก (ชื่อ/เปอร์เซ็นต์/สี กี่ระดับก็ได้) · สูตรเหลือขายกี่วัน
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Card, ColorPicker, Form, Input, InputNumber, Modal, Select, Space, Typography } from "antd";
import { useEffect, useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { OUT_COLOR } from "@/app/lib/pif/reorder";

export function ConfigModal({ open, config, onClose, onSaved }: { open: boolean; config: any; onClose: () => void; onSaved: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open && config) form.setFieldsValue({ coverMonths: config.coverMonths, levels: [...config.levels].reverse(), daysMonths: config.daysMonths, daysDivisor: config.daysDivisor ?? undefined });
  }, [open, config, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    const ok = await run(api.purchasing.put("/settings", { reorder_cover_months: v.coverMonths, reorder_stock_levels: v.levels || [], reorder_days_months: v.daysMonths, reorder_days_divisor: v.daysDivisor ?? null }), tr("บันทึกค่าตั้งแล้ว"));
    setBusy(false);
    if (ok) onSaved();
  };
  const help = { fontSize: 12 } as const;
  return (
    <Modal title={tr("ตั้งค่าการแนะนำและแจ้งเตือนสต๊อก")} open={open} width={640} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} confirmLoading={busy} onOk={save} onCancel={onClose}>
      <Form form={form} layout="vertical">
        <Card size="small" title={tr("1. จำนวนแนะนำ")} style={{ marginBottom: 12 }}>
          <Form.Item name="coverMonths" label={tr("สต๊อกที่มี + ที่จะสั่ง ต้องพอขาย (เดือน)")} rules={[{ required: true, type: "number", min: 0.1, max: 24, message: tr("0.1–24 เดือน") }]} style={{ marginBottom: 4 }}>
            <InputNumber min={0.1} max={24} step={0.1} style={{ width: 140 }} />
          </Form.Item>
          <Typography.Text type="secondary" style={help}>{tr("แนะนำ = ขายเฉลี่ย/เดือน × ค่านี้ − สต๊อกที่มี ปัดขึ้นเป็นหน่วยซื้อ · มีพออยู่แล้วจะไม่ขึ้นแนะนำ · สินค้าที่ตั้งค่าเองรายตัวใช้ค่าของตัวเอง")}</Typography.Text>
        </Card>
        <Card size="small" title={tr("2. ระดับเตือนสต๊อก")} style={{ marginBottom: 12 }}>
          <Form.List name="levels">
            {(fields, { add, remove }) => (
              <>
                {fields.map((f) => (
                  <Space key={f.key} align="baseline" style={{ display: "flex" }}>
                    <Form.Item name={[f.name, "color"]} getValueFromEvent={(c) => c.toHexString().slice(0, 7)} style={{ marginBottom: 8 }}>
                      <ColorPicker disabledAlpha />
                    </Form.Item>
                    <Form.Item name={[f.name, "name"]} rules={[{ required: true, whitespace: true, message: tr("ใส่ชื่อ") }]} style={{ marginBottom: 8 }}>
                      <Input maxLength={40} placeholder={tr("ชื่อ เช่น ใกล้หมด")} style={{ width: 200 }} />
                    </Form.Item>
                    <span>{tr("เหลือไม่เกิน")}</span>
                    <Form.Item
                      name={[f.name, "pct"]}
                      rules={[
                        { required: true, type: "number", min: 0.1, max: 1000, message: tr("0.1–1000") },
                        { validator: (_, v) => ((form.getFieldValue("levels") || []).filter((l: any) => l?.pct === v).length > 1 ? Promise.reject(new Error(tr("ซ้ำกับระดับอื่น"))) : Promise.resolve()) },
                      ]}
                      style={{ marginBottom: 8 }}
                    >
                      <InputNumber min={0.1} max={1000} addonAfter="%" style={{ width: 120 }} />
                    </Form.Item>
                    <Button type="text" danger icon={<DeleteOutlined />} aria-label={tr("ลบระดับ")} onClick={() => remove(f.name)} />
                  </Space>
                ))}
                <Space style={{ display: "flex", marginBottom: 8 }}><span style={{ display: "inline-block", width: 24, height: 24, borderRadius: 4, background: OUT_COLOR, verticalAlign: "middle" }} /><b style={{ color: OUT_COLOR }}>{tr("สินค้าหมด")}</b><span>{tr("เหลือ 0 (สีแดงเสมอ)")}</span></Space>
                {fields.length < 10 && <Button size="small" icon={<PlusOutlined />} onClick={() => add({ color: "#faad14" })}>{tr("เพิ่มระดับ")}</Button>}
              </>
            )}
          </Form.List>
          <div style={{ marginTop: 8 }}><Typography.Text type="secondary" style={help}>{tr("% เทียบกับยอดขายเฉลี่ยต่อเดือน เช่น ขายเดือนละ 100 ตั้ง 40% = เตือนเมื่อเหลือ 40 ชิ้นลงไป · ถ้าเข้าหลายระดับใช้ระดับที่ต่ำที่สุด")}</Typography.Text></div>
        </Card>
        <Card size="small" title={tr("3. เหลือขายอีกกี่วัน")}>
          <Space wrap align="start">
            <Form.Item name="daysMonths" label={tr("ใช้ยอดขายของ")} style={{ marginBottom: 4 }}>
              <Select style={{ width: 220 }} options={[{ value: 1, label: tr("เดือนเต็มล่าสุด") }, ...[3, 6, 12].map((n) => ({ value: n, label: tr("เฉลี่ย {0} เดือนเต็มล่าสุด", n) }))]} />
            </Form.Item>
            <Form.Item name="daysDivisor" label={tr("หารด้วยกี่วันต่อเดือน")} style={{ marginBottom: 4 }}>
              <InputNumber min={1} max={31} precision={0} placeholder={tr("วันจริงของเดือน")} style={{ width: 180 }} />
            </Form.Item>
          </Space>
          <Typography.Text type="secondary" style={help}>{tr("ขาย/วัน = ยอดขายเดือนเต็ม ÷ จำนวนวันของเดือนนั้น แล้วเหลือขายอีกกี่วัน = สต๊อก ÷ ขาย/วัน · เว้นว่างช่องวัน = ใช้จำนวนวันจริง (28–31)")}</Typography.Text>
        </Card>
      </Form>
    </Modal>
  );
}
