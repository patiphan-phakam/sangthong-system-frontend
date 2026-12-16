"use client";
// ฟอร์มดีล 1 อัน (spec 3.8 SRC-0063/0064) — ใช้ทั้งหน้าดีลของร้าน และหน้าผู้แทนกรอกดีล
// ชื่อ · ราคาตั้ง · ซื้อครบ (จำนวน + หน่วย) · แถมหลายช่อง · ส่วนลดหลายช่อง (ลดต่อกัน) · ส่วนลดเงินสด · ช่วงวันที่
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, FormInstance, Input, InputNumber, Select, Space, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect } from "react";
import { ProductPicker, useProductUnits } from "./pickers";

function UnitField({ form, path, proId }: { form: FormInstance; path: (string | number)[]; proId?: string }) {
  const units = useProductUnits(proId);
  const unitName = Form.useWatch([...path, "unitName"], form);
  useEffect(() => {
    if (units.length && !units.some((u) => u.unitName === unitName)) {
      form.setFieldValue([...path, "unitName"], units[0].unitName);
      form.setFieldValue([...path, "unitNum"], units[0].unitNum);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units]);
  return (
    <Select
        value={unitName}
        style={{ width: 140 }}
        placeholder={tr("หน่วย")}
        onChange={(v) => {
          const u = units.find((x) => x.unitName === v);
          form.setFieldValue([...path, "unitName"], v);
          form.setFieldValue([...path, "unitNum"], u?.unitNum || 1);
        }}
        options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))}
      />
  );
}

function FreeRow({ form, name, remove, ownerProId }: { form: FormInstance; name: number; remove: (n: number) => void; ownerProId: string }) {
  const proId = Form.useWatch(["frees", name, "proId"], form);
  return (
    <Space align="start" wrap>
      <Form.Item name={[name, "proId"]} initialValue={ownerProId} rules={[{ required: true, message: tr("สินค้าที่แถม") }]} style={{ width: 300, marginBottom: 8 }}>
        <ProductPicker placeholder={tr("สินค้าที่แถม (เดิมหรือตัวอื่น)")} />
      </Form.Item>
      <Form.Item name={[name, "qty"]} rules={[{ required: true, message: tr("จำนวน") }]} style={{ marginBottom: 8 }}>
        <InputNumber min={0} placeholder={tr("จำนวน")} style={{ width: 100 }} />
      </Form.Item>
      <Form.Item name={[name, "unitName"]} hidden><Input /></Form.Item>
      <Form.Item name={[name, "unitNum"]} hidden><InputNumber /></Form.Item>
      <UnitField form={form} path={["frees", name]} proId={proId} />
      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
    </Space>
  );
}

export function DealFormFields({ form, proId }: { form: FormInstance; proId: string }) {
  return (
    <>
      <Space wrap align="start">
        <Form.Item name="name" label={tr("ชื่อดีล")} rules={[{ required: true, message: tr("ตั้งชื่อ เช่น เล็ก / กลาง / ใหญ่") }]}>
          <Input style={{ width: 180 }} placeholder={tr("เล็ก / กลาง / ใหญ่ / โปร...")} />
        </Form.Item>
        <Form.Item name="minQty" label={tr("ซื้อครบ")} rules={[{ required: true, message: tr("จำนวน") }]}>
          <InputNumber min={0.001} style={{ width: 110 }} />
        </Form.Item>
        <Form.Item label={tr("หน่วยของดีล")} required>
          <Form.Item name="unitName" hidden><Input /></Form.Item>
          <Form.Item name="unitNum" hidden><InputNumber /></Form.Item>
          <UnitField form={form} path={[]} proId={proId} />
        </Form.Item>
        <Form.Item name="listPrice" label={tr("ราคาตั้ง / หน่วยดีล")} tooltip={tr("ส่วนลดคิดจากราคานี้ — ไม่ใส่ = ใช้ราคาซื้อล่าสุด")}>
          <InputNumber min={0} style={{ width: 140 }} />
        </Form.Item>
      </Space>
      <Typography.Text strong style={{ display: "block" }}>{tr("ของแถม (ได้ทุก ๆ ครั้งที่ครบ)")}</Typography.Text>
      <Form.List name="frees">
        {(fields, { add, remove }) => (
          <div style={{ margin: "6px 0 12px" }}>
            {fields.map((f) => <FreeRow key={f.key} form={form} name={f.name} remove={remove} ownerProId={proId} />)}
            <Button size="small" icon={<PlusOutlined />} onClick={() => add({ proId, qty: 1 })}>{tr("เพิ่มช่องแถม")}</Button>
          </div>
        )}
      </Form.List>
      <Typography.Text strong style={{ display: "block" }}>{tr("ส่วนลด % (หลายช่อง ลดต่อกันตามลำดับ)")}</Typography.Text>
      <Form.List name="discounts">
        {(fields, { add, remove }) => (
          <Space wrap style={{ margin: "6px 0 12px" }}>
            {fields.map((f, i) => (
              <Space key={f.key} size={2}>
                <Form.Item name={f.name} noStyle>
                  <InputNumber min={0} max={99.99} addonBefore={tr("ช่อง {0}", i + 1)} addonAfter="%" style={{ width: 170 }} />
                </Form.Item>
                <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => remove(f.name)} />
              </Space>
            ))}
            <Button size="small" icon={<PlusOutlined />} onClick={() => add()}>{tr("เพิ่มช่องส่วนลด")}</Button>
          </Space>
        )}
      </Form.List>
      <Space wrap>
        <Form.Item name="cashDiscPct" label={tr("ส่วนลดเงินสด % (เฉพาะจ่ายสด/จ่ายเร็ว ลดทั้งใบ)")}>
          <InputNumber min={0} max={99.99} addonAfter="%" style={{ width: 140 }} />
        </Form.Item>
        <Form.Item name="range" label={tr("ช่วงวันที่ (ไม่ใส่ = ใช้ได้จนยกเลิก)")}>
          <DatePicker.RangePicker format="DD/MM/YYYY" allowEmpty={[true, true]} />
        </Form.Item>
      </Space>
    </>
  );
}

// ฟอร์ม → body API
export function dealBody(v: any) {
  return {
    name: v.name,
    unitName: v.unitName,
    unitNum: v.unitNum || 1,
    minQty: v.minQty,
    listPrice: v.listPrice ?? null,
    cashDiscPct: v.cashDiscPct ?? 0,
    frees: (v.frees || []).filter((f: any) => f?.proId && f?.qty).map((f: any) => ({ proId: f.proId, qty: f.qty, unitName: f.unitName, unitNum: f.unitNum || 1 })),
    discounts: (v.discounts || []).filter((d: any) => Number(d) > 0),
    validFrom: v.range?.[0] ? dayjs(v.range[0]).format("YYYY-MM-DD") : null,
    validTo: v.range?.[1] ? dayjs(v.range[1]).format("YYYY-MM-DD") : null,
  };
}

// ดีล (def จาก API) → ค่าฟอร์ม
export function dealForm(def: any) {
  if (!def) return { frees: [], discounts: [] };
  return {
    name: def.name,
    unitName: def.unitName,
    unitNum: def.unitNum,
    minQty: def.minQty,
    listPrice: def.listPrice ?? undefined,
    cashDiscPct: def.cashDiscPct || undefined,
    frees: (def.frees || []).map((f: any) => ({ ...f })),
    discounts: def.discounts || [],
    range: def.validFrom || def.validTo ? [def.validFrom ? dayjs(def.validFrom) : null, def.validTo ? dayjs(def.validTo) : null] : undefined,
  };
}

// สรุปดีลเป็นข้อความเดียว
export function dealText(d: any, names: Record<string, string> = {}) {
  if (!d) return "";
  const parts = [tr("ซื้อครบ {0} {1}", d.minQty, d.unitName)];
  if (d.listPrice) parts.push(tr("ราคาตั้ง {0}/{1}", Number(d.listPrice).toLocaleString("th-TH"), d.unitName));
  (d.discounts || []).forEach((p: number) => parts.push(tr("ลด {0}%", p)));
  (d.frees || []).forEach((f: any) => parts.push(tr("แถม {0} {1}{2}", f.qty, f.unitName, f.proId !== d.owner && names[f.proId] ? ` ${names[f.proId]}` : "")));
  if (d.cashDiscPct) parts.push(tr("จ่ายสดลดทั้งใบ {0}%", d.cashDiscPct));
  if (d.validFrom || d.validTo) parts.push(`${d.validFrom ? dayjs(d.validFrom).format("DD/MM/YY") : "…"}–${d.validTo ? dayjs(d.validTo).format("DD/MM/YY") : "…"}`);
  return parts.join(" · ");
}
