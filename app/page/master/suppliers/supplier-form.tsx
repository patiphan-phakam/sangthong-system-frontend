"use client";
// ช่องเฉพาะผู้ขาย + แปลงค่าฟอร์มเป็น body API — ใช้ทั้งหน้าสร้าง (suppliers) และหน้ารายละเอียด (suppliers/[id])
import { tr } from "@/app/lib/pif/i18n";
import { Col, Form, Input, InputNumber, Row, Select, Switch } from "antd";
import { PRODUCT_STATUS } from "@/app/lib/pif/master";

// ช่องเฉพาะผู้ขาย (ใช้ทั้งสร้างและแก้)
export function SupplierFormFields({ taxCodes, withStatus }: { taxCodes: any[]; withStatus?: boolean }) {
  return (
    <Row gutter={12}>
      <Col span={6}><Form.Item name="legacyCode" label={tr("รหัส Membersoft")}><Input maxLength={30} /></Form.Item></Col>
      <Col span={6}><Form.Item name="vatRegistered" label={tr("จดทะเบียน VAT")} valuePropName="checked"><Switch /></Form.Item></Col>
      <Col span={12}><Form.Item name="defaultPurchaseTax" label={tr("ภาษีซื้อเริ่มต้น")}><Select allowClear options={taxCodes.map((t) => ({ value: t.code, label: t.name || t.code }))} /></Form.Item></Col>
      <Col span={6}><Form.Item name="paymentTermDays" label={tr("เครดิต (วัน)")}><InputNumber min={0} max={365} precision={0} style={{ width: "100%" }} /></Form.Item></Col>
      <Col span={6}><Form.Item name="leadTimeDays" label={tr("ส่งของภายใน (วัน)")}><InputNumber min={0} max={365} precision={0} style={{ width: "100%" }} /></Form.Item></Col>
      <Col span={6}><Form.Item name="minOrderAmount" label={tr("ยอดสั่งขั้นต่ำ (บาท)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
      {withStatus && <Col span={6}><Form.Item name="status" label={tr("สถานะ")}><Select options={Object.entries(PRODUCT_STATUS).map(([k, s]) => ({ value: k, label: k === "discontinued" ? tr("เลิกติดต่อ") : s.label }))} /></Form.Item></Col>}
    </Row>
  );
}

export const supplierBody = (v: any) => ({
  ...v,
  taxId: v.taxId || null,
  branchNo: v.branchNo || null,
  legacyCode: v.legacyCode || null,
  defaultPurchaseTax: v.defaultPurchaseTax || null,
  paymentTermDays: v.paymentTermDays ?? null,
  leadTimeDays: v.leadTimeDays ?? null,
  minOrderAmount: v.minOrderAmount ?? null,
});
