"use client";
// แก้รายการ PO: กรอกตามหน่วยซื้อ (เช่น กล่อง) → ส่ง API เป็นหน่วยย่อย (qtyBase, basePrice ต่อหน่วยย่อย)
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, FormInstance, InputNumber, Select, Space, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect } from "react";
import { money } from "@/app/lib/pif/labels";
import { ProductPicker, useProductUnits } from "@/app/lib/pif/pickers";

export interface LineForm {
  proId?: string;
  unitName?: string;
  unitNum?: number;
  qty?: number; // ตามหน่วยซื้อ
  free?: number; // แถม ตามหน่วยซื้อ
  price?: number; // ราคาต่อหน่วยซื้อ
  eta?: any;
}

// แปลงฟอร์ม → body ของ API
export function toApiLines(lines: LineForm[]) {
  return (lines || [])
    .filter((l) => l && l.proId)
    .map((l) => {
      const unitNum = Number(l.unitNum) || 1;
      return {
        proId: l.proId,
        unitName: l.unitName || "หน่วย",
        unitNum,
        qtyBase: (Number(l.qty) || 0) * unitNum,
        freeBase: (Number(l.free) || 0) * unitNum,
        basePrice: Math.round(((Number(l.price) || 0) / unitNum) * 10000) / 10000,
        eta: l.eta ? dayjs(l.eta).format("YYYY-MM-DD") : undefined,
      };
    });
}

// API (หน่วยย่อย) → ฟอร์ม (หน่วยซื้อ)
export function fromApiLines(lines: any[]): LineForm[] {
  return (lines || []).map((l) => {
    const unitNum = Number(l.unitNum) || 1;
    return {
      proId: l.proId,
      unitName: l.unitName,
      unitNum,
      qty: Number(l.qtyBase) / unitNum,
      free: Number(l.freeBase) / unitNum,
      price: Math.round(Number(l.basePrice) * unitNum * 100) / 100,
      eta: l.eta ? dayjs(l.eta) : undefined,
    };
  });
}

function LineRow({ form, name, remove }: { form: FormInstance; name: number; remove: (n: number) => void }) {
  const proId = Form.useWatch(["lines", name, "proId"], form);
  const unitName = Form.useWatch(["lines", name, "unitName"], form);
  const qty = Form.useWatch(["lines", name, "qty"], form);
  const price = Form.useWatch(["lines", name, "price"], form);
  const units = useProductUnits(proId);

  // เลือกสินค้าใหม่ → ตั้งหน่วยแรกให้อัตโนมัติ
  useEffect(() => {
    if (!proId || !units.length) return;
    if (!units.some((u) => u.unitName === unitName)) {
      form.setFieldValue(["lines", name, "unitName"], units[0].unitName);
      form.setFieldValue(["lines", name, "unitNum"], units[0].unitNum);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proId, units]);

  return (
    <Space align="start" wrap style={{ display: "flex", marginBottom: 4 }}>
      <Form.Item name={[name, "proId"]} rules={[{ required: true, message: "เลือกสินค้า" }]} style={{ width: 320, marginBottom: 8 }}>
        <ProductPicker />
      </Form.Item>
      <Form.Item name={[name, "unitName"]} rules={[{ required: true, message: "หน่วย" }]} style={{ width: 150, marginBottom: 8 }}>
        <Select
          placeholder="หน่วย"
          options={(units.length ? units : unitName ? [{ unitName, unitNum: form.getFieldValue(["lines", name, "unitNum"]) || 1 }] : []).map((u) => ({
            value: u.unitName,
            label: `${u.unitName} (×${u.unitNum})`,
          }))}
          onChange={(v) => {
            const u = units.find((x) => x.unitName === v);
            if (u) form.setFieldValue(["lines", name, "unitNum"], u.unitNum);
          }}
        />
      </Form.Item>
      <Form.Item name={[name, "unitNum"]} hidden>
        <InputNumber />
      </Form.Item>
      <Form.Item name={[name, "qty"]} rules={[{ required: true, message: "จำนวน" }]} style={{ marginBottom: 8 }}>
        <InputNumber min={0} placeholder="จำนวน" style={{ width: 100 }} />
      </Form.Item>
      <Form.Item name={[name, "free"]} style={{ marginBottom: 8 }}>
        <InputNumber min={0} placeholder="แถม" style={{ width: 90 }} />
      </Form.Item>
      <Form.Item name={[name, "price"]} rules={[{ required: true, message: "ราคา" }]} style={{ marginBottom: 8 }}>
        <InputNumber min={0} placeholder="ราคา/หน่วย" style={{ width: 120 }} />
      </Form.Item>
      <Form.Item name={[name, "eta"]} style={{ marginBottom: 8 }}>
        <DatePicker placeholder="วันส่ง" format="DD/MM/YYYY" />
      </Form.Item>
      <Typography.Text type="secondary" style={{ lineHeight: "32px", width: 110, textAlign: "right" }}>
        {money((Number(qty) || 0) * (Number(price) || 0))}
      </Typography.Text>
      <Button icon={<DeleteOutlined />} danger type="text" onClick={() => remove(name)} />
    </Space>
  );
}

export function LinesEditor({ form }: { form: FormInstance }) {
  return (
    <>
      <Typography.Text type="secondary">
        สินค้า · หน่วยซื้อ · จำนวน · แถม · ราคาต่อหน่วยซื้อ · วันส่ง · ยอด
      </Typography.Text>
      <Form.List name="lines">
        {(fields, { add, remove }) => (
          <div style={{ marginTop: 8 }}>
            {fields.map((f) => (
              <LineRow key={f.key} form={form} name={f.name} remove={remove} />
            ))}
            <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ qty: 1 })} block>
              เพิ่มรายการ
            </Button>
          </div>
        )}
      </Form.List>
    </>
  );
}
