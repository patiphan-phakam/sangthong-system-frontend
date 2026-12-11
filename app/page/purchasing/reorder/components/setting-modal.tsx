"use client";
// ตั้งค่าการซื้อรายสินค้า: ผู้ขาย แผนก หน่วยซื้อ ตัวคูณจุดสั่งซื้อ เดือนที่ให้พอขาย
import { tr } from "@/app/lib/pif/i18n";
import { Form, InputNumber, Modal, Select, Space } from "antd";
import { useEffect } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { SupplierSelect, useProductUnits, useSuppliers } from "@/app/lib/pif/pickers";

export function SettingModal({ row, onClose, onSaved }: { row: any; onClose: () => void; onSaved: () => void }) {
  const api = usePif();
  const { byId } = useSuppliers();
  const [form] = Form.useForm();
  const supplierId = Form.useWatch("supplierId", form);
  const units = useProductUnits(row?.proId);
  useEffect(() => {
    if (!row) return;
    const s = row.setting;
    form.setFieldsValue(s ? { supplierId: s.supplierId, departmentId: s.departmentId, purchaseUnitName: s.purchaseUnitName, ropFactor: s.ropFactor === null ? undefined : Number(s.ropFactor), coverMonths: s.coverMonths === null ? undefined : Number(s.coverMonths), minExpiryMonths: s.minExpiryMonths ?? undefined } : {});
  }, [row, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const u = units.find((x) => x.unitName === v.purchaseUnitName);
    if (await run(api.purchasing.put(`/product-settings/${encodeURIComponent(row.proId)}`, { ...v, purchaseUnitNum: u?.unitNum || 1 }), tr("บันทึกการตั้งค่าแล้ว"))) onSaved();
  };
  return (
    <Modal title={tr("ตั้งค่าการซื้อ · {0}", row?.name || row?.proId)} open={!!row} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={onClose} destroyOnClose>
      <Form form={form} layout="vertical" onValuesChange={(c) => "supplierId" in c && form.setFieldValue("departmentId", undefined)}>
        <Form.Item name="supplierId" label={tr("ผู้ขาย")} rules={[{ required: true, message: tr("เลือกผู้ขาย") }]}>
          <SupplierSelect />
        </Form.Item>
        <Form.Item name="departmentId" label={tr("แผนก (เซลล์ที่ดูแล)")}>
          <Select allowClear options={(byId[supplierId]?.departments || []).map((d) => ({ value: d.id, label: d.name }))} />
        </Form.Item>
        <Form.Item name="purchaseUnitName" label={tr("หน่วยซื้อหลัก")} rules={[{ required: true, message: tr("เลือกหน่วย") }]}>
          <Select options={units.map((u) => ({ value: u.unitName, label: `${u.unitName} (×${u.unitNum})` }))} />
        </Form.Item>
        <Space wrap>
          <Form.Item name="ropFactor" label={tr("ตัวคูณจุดสั่งซื้อ")} tooltip={tr("ROP = ขายเฉลี่ย/เดือน × ตัวคูณ (ว่าง = 0.5)")}>
            <InputNumber min={0} step={0.1} style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="coverMonths" label={tr("ให้พอขายกี่เดือน")} tooltip={tr("ใช้คิดจำนวนแนะนำ (ว่าง = ใช้ค่ารวมในหน้าตั้งค่าการแนะนำ)")}>
            <InputNumber min={0} step={0.1} style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="minExpiryMonths" label={tr("อายุขั้นต่ำตอนรับ (เดือน)")} tooltip={tr("ว่าง = ใช้ค่าของผู้ขาย")}>
            <InputNumber min={0} style={{ width: 130 }} />
          </Form.Item>
        </Space>
      </Form>
    </Modal>
  );
}
