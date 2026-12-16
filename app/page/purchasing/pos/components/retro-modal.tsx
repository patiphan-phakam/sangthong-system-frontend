"use client";
// รับของที่ไม่มี PO (spec 5.3) — สร้าง PO ย้อนหลังติดป้าย "ไม่มี PO" แล้วไปหน้า PO เพื่อรับตามปกติ
// ทุกบรรทัดต้องพี่แจ็คอนุมัติก่อนเข้าสต๊อก/ตั้งหนี้ (พี่แจ็ครับเองได้ทันที)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Form, Input, Modal, Select, Space } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";
import { LinesEditor, toApiLines } from "./lines-editor";

export function RetroModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const api = usePif();
  const router = useRouter();
  const { byId } = useSuppliers();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const supplierId = Form.useWatch("supplierId", form);
  const reason = Form.useWatch("reason", form);
  const reasons = useLoad<string[]>(() => (api.ready && open ? api.purchasing.get("/retro-reasons") : null), [api, open]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const lines = toApiLines(v.lines).map((l) => ({ ...l, dealSel: "none" }));
    if (!lines.length) return;
    setSaving(true);
    const po = await run<any>(api.purchasing.post("/pos/retro", { supplierId: v.supplierId, departmentId: v.departmentId, reason: v.reason, note: v.note, lines }), tr("สร้าง PO ย้อนหลังแล้ว — กดรับสินค้าต่อได้เลย"));
    setSaving(false);
    if (po) {
      onClose();
      form.resetFields();
      router.push(`/page/purchasing/pos/${po.id}?receive=1`);
    }
  };
  return (
    <Modal title={tr("รับของที่ไม่มี PO")} open={open} width={1150} okText={tr("สร้าง PO ย้อนหลัง แล้วรับของ")} cancelText={tr("ยกเลิก")} confirmLoading={saving} onOk={save} onCancel={onClose} destroyOnClose>
      <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ของที่ไม่มี PO ทุกรายการต้องให้พี่แจ็คอนุมัติก่อนเข้าสต๊อกและตั้งหนี้ — ระบบบันทึกประวัติไว้")} />
      <Form form={form} layout="vertical" initialValues={{ lines: [{ qty: 1 }] }} onValuesChange={(c) => "supplierId" in c && form.setFieldValue("departmentId", undefined)}>
        <Space wrap>
          <Form.Item name="supplierId" label={tr("บริษัท")} rules={[{ required: true, message: tr("เลือกบริษัท") }]} style={{ width: 360 }}><SupplierSelect activeOnly={false} /></Form.Item>
          <Form.Item name="departmentId" label={tr("แผนก / ผู้แทน (ถ้ามี)")} style={{ width: 260 }}>
            <Select allowClear options={(byId[supplierId]?.departments || []).map((d) => ({ value: d.id, label: d.name }))} />
          </Form.Item>
          <Form.Item name="reason" label={tr("เหตุผล")} rules={[{ required: true, message: tr("เลือกเหตุผล") }]} style={{ width: 340 }}>
            <Select options={(reasons.data || []).map((r) => ({ value: r, label: r }))} />
          </Form.Item>
        </Space>
        <Form.Item name="note" label={tr("รายละเอียด")} rules={[{ required: reason === "อื่น ๆ", message: tr("ใส่รายละเอียด") }]}><Input.TextArea rows={2} /></Form.Item>
        <LinesEditor form={form} />
      </Form>
    </Modal>
  );
}
