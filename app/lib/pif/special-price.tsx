"use client";
// ราคาพิเศษลูกค้า (รายสินค้า + เงื่อนไขหน่วย/จำนวน เช่น ต้องซื้อยกลัง) — ใช้ทั้งหน้าสินค้าและหน้าราคาพิเศษ
// ราคาพิเศษใช้จนกว่าจะ reset และชนะราคาปกติเสมอ (แม้ราคาปกติถูกกว่า) · ตั้งได้เฉพาะผู้มีสิทธิ์ customer_price.manage (พี่แจ็ค)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Col, Form, Input, InputNumber, Modal, Row, Select, message } from "antd";
import { useEffect, useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { CustomerPicker, fmtMoney, fmtQty, MasterProductPicker } from "@/app/lib/pif/master";

export function SpecialPriceModal({ open, customerId, productId, onClose, onSaved }: { open: boolean; customerId?: string; productId?: string; onClose: () => void; onSaved: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const pid = Form.useWatch("productId", form);
  const priceUnitId = Form.useWatch("priceUnitId", form);
  const [product, setProduct] = useState<any>(null);
  const [warn, setWarn] = useState<any>(null);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ customerId, productId, minQty: 1 });
    setWarn(null);
  }, [open, customerId, productId, form]);

  useEffect(() => {
    if (!pid || !api.ready) return setProduct(null);
    api.master.get(`/products/${pid}`).then((r) => {
      setProduct(r.data);
      const base = r.data.units.find((u: any) => u.isBase);
      if (!form.getFieldValue("priceUnitId")) form.setFieldsValue({ priceUnitId: base?.id });
    });
  }, [pid, api, form]);

  const units = (product?.units || []).filter((u: any) => u.status === "active");
  const unit = units.find((u: any) => u.id === priceUnitId);
  const levelPrices = (product?.prices || []).filter((p: any) => p.productUnitId === priceUnitId && Number(p.minQty) === 1);

  const save = async () => {
    if (warn) return onClose();
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r: any = await run(api.master.post("/customer-prices", { ...v, conditionUnitId: v.conditionUnitId || null }), tr("ตั้งราคาพิเศษแล้ว"));
    if (!r) return;
    onSaved();
    if (r.belowCost) setWarn(r);
    else onClose();
  };

  return (
    <Modal title={tr("ตั้งราคาพิเศษลูกค้า")} open={open} width={640} okText={warn ? tr("ปิด") : tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={onClose} destroyOnClose>
      {warn ? (
        <Alert type="warning" showIcon message={tr("บันทึกแล้ว แต่ราคาต่ำกว่าต้นทุน")} description={tr("ราคา {0} — ต้นทุนเฉลี่ยต่อหน่วยฐาน {1} (ระบบบันทึกแจ้งเตือนแล้ว)", fmtMoney(warn.price), fmtMoney(warn.avgCostPerBase))} />
      ) : (
        <Form form={form} layout="vertical">
          <Row gutter={8}>
            <Col span={24}><Form.Item name="customerId" label={tr("ลูกค้า")} rules={[{ required: true, message: tr("เลือกลูกค้า") }]}><CustomerPicker /></Form.Item></Col>
            {productId ? (
              <Col span={24}>
                <Form.Item name="productId" hidden><Input /></Form.Item>
                <Form.Item label={tr("สินค้า")}><Input disabled value={product ? `${product.code} · ${product.nameTh}` : ""} /></Form.Item>
              </Col>
            ) : (
              <Col span={24}><Form.Item name="productId" label={tr("สินค้า")} rules={[{ required: true, message: tr("เลือกสินค้า") }]}><MasterProductPicker onChange={() => form.setFieldsValue({ priceUnitId: undefined, conditionUnitId: undefined })} /></Form.Item></Col>
            )}
            <Col span={12}><Form.Item name="priceUnitId" label={tr("ราคาต่อหน่วย")} rules={[{ required: true, message: tr("เลือกหน่วย") }]}><Select options={units.map((u: any) => ({ value: u.id, label: u.uom?.nameTh }))} /></Form.Item></Col>
            <Col span={12}>
              <Form.Item name="price" label={tr("ราคาพิเศษ (บาท / {0})", unit?.uom?.nameTh || tr("หน่วย"))} rules={[{ required: true, message: tr("ใส่ราคา") }]} extra={levelPrices.length ? tr("ราคาปกติ: {0}", levelPrices.map((p: any) => `${p.priceLevel?.code} ${fmtMoney(p.price)}`).join(" · ")) : undefined}>
                <InputNumber min={0} step={0.25} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col span={12}><Form.Item name="conditionUnitId" label={tr("เงื่อนไข: ต้องซื้อเป็นหน่วย")} extra={tr("ว่าง = ซื้อหน่วยไหนก็ได้ราคานี้")}><Select allowClear options={units.map((u: any) => ({ value: u.id, label: `${u.uom?.nameTh} (×${fmtQty(u.factorToBase)})` }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="minQty" label={tr("ขั้นต่ำ (จำนวน)")}><InputNumber min={1} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={24}><Form.Item name="note" label={tr("หมายเหตุ (ตกลงกันอย่างไร)")}><Input maxLength={300} /></Form.Item></Col>
          </Row>
        </Form>
      )}
    </Modal>
  );
}

// reset ราคาพิเศษ — { customerId } / { productId } / ทั้งคู่ / { all: true } ต้องมีเหตุผล
export function confirmReset(api: ReturnType<typeof usePif>, scope: { customerId?: string; productId?: string; all?: boolean }, title: string, onDone: () => void) {
  let reason = "";
  Modal.confirm({
    title,
    content: (
      <>
        <p>{tr("ลูกค้าจะกลับไปใช้ระดับราคาปกติของตัวเอง — ประวัติยังเก็บไว้")}</p>
        <Input.TextArea autoFocus rows={3} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />
      </>
    ),
    okText: tr("รีเซ็ต"),
    okButtonProps: { danger: true },
    cancelText: tr("ยกเลิก"),
    onOk: async () => {
      if (!reason.trim()) {
        message.warning(tr("ใส่เหตุผลก่อน"));
        throw new Error("no reason");
      }
      const r: any = await run(api.master.post("/customer-prices/reset", { ...scope, reason: reason.trim() }));
      if (r) {
        message.success(tr("Reset แล้ว {0} รายการ", r.affected));
        onDone();
      }
    },
  });
}
