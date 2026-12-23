"use client";
// ใบส่งสินค้าขายส่ง (VAL-0025 R23-S1/S2): ปุ่มในหน้าขาย — ไม่รับเงิน ลงบัญชีลูกหนี้ทั้งใบ ตรวจวงเงินเหมือนขายเชื่อ
// มี VAT = ใบส่งสินค้า/ใบกำกับภาษี (ต้องมีชื่อ/ที่อยู่ผู้ซื้อ) · ไม่มี VAT = ใบส่งสินค้า · ค่าเริ่มตามลูกค้า (ข้อมูลหลัก > เครดิต) แก้ต่อบิลได้
// API: POST /svc/sales/sales/checkout {docKind: "delivery", buyer, ...} · GET /svc/master/customers/:id
import { Alert, Descriptions, Form, Input, Modal, Radio, Space, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { run } from "@/app/lib/pif/api";
import { tr } from "@/app/lib/pif/i18n";
import { baht } from "@/app/lib/pif/pos";
import { CreditPanel, CreditState } from "@/app/lib/pif/pos-credit";

export const openDeliveryNote = (id: string) => window.open(`/print/delivery-note/${id}`, "_blank", "width=900,height=1000");

const addrText = (a: any) => [a.line1, a.line2, a.subdistrict, a.district, a.province, a.postcode].filter(Boolean).join(" ");

export function DeliveryNoteModal({ api, open, customer, totals, vatMode, quoting, body, seller, onVat, onClose, onDone }: {
  api: any; open: boolean; customer?: { id: string; code: string; name: string } | null; totals: any; vatMode: string; quoting: boolean;
  body: any; seller?: string; onVat: (v: string) => void; onClose: () => void; onDone: (sale: any) => void;
}) {
  const [form] = Form.useForm();
  const [credit, setCredit] = useState<CreditState>({ ok: false, loading: false });
  const [busy, setBusy] = useState(false);
  const withVat = vatMode !== "none";
  useEffect(() => {
    if (!open || !customer?.id) return;
    form.resetFields();
    form.setFieldsValue({ buyerName: customer.name });
    api.master.get(`/customers/${customer.id}`).then((r: any) => {
      const p = r.data?.party || {};
      const addrs = p.addresses || [];
      const a = addrs.find((x: any) => x.kind === "billing") || addrs.find((x: any) => x.kind === "office") || addrs[0];
      form.setFieldsValue({ buyerName: p.legalName || customer.name, buyerTaxId: p.taxId || "", buyerBranchNo: p.branchNo || "", buyerAddress: a ? addrText(a) : "" });
    }).catch(() => null);
  }, [open, customer?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async () => {
    const v = withVat ? await form.validateFields().catch(() => null) : form.getFieldsValue();
    if (!v) return;
    setBusy(true);
    const r = await run<any>(api.sales.post("/sales/checkout", {
      ...body, docKind: "delivery", customerCode: customer?.code, customerName: customer?.name, seller: seller || undefined, buyer: v, payments: [],
    }), tr("ออกใบส่งสินค้าแล้ว"));
    setBusy(false);
    if (!r) return;
    openDeliveryNote(r.id);
    onDone(r);
  };
  const total = Number(totals?.total) || 0;
  return (
    <Modal open={open} onCancel={onClose} width={640} title={tr("บันทึกใบส่งสินค้า (ขายส่ง)")} okText={tr("บันทึกใบส่งสินค้า")} confirmLoading={busy} onOk={submit}
      okButtonProps={{ disabled: !customer?.id || quoting || !(total > 0) || !credit.ok }} destroyOnClose>
      {!customer?.id ? <Alert type="error" showIcon message={tr("ใบส่งสินค้าต้องเลือกลูกค้าที่มีเครดิตก่อน")} /> : (
        <>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>{tr("ไม่รับเงินตอนนี้ — ตั้งหนี้ที่ลูกหนี้ทั้งใบ ลูกค้าชำระภายหลังที่หน้า ลูกหนี้ → รับชำระ · ตัดสต๊อกตอนบันทึก · พิมพ์ A4 2 สำเนา")}</Typography.Paragraph>
          <Descriptions size="small" column={2} bordered style={{ marginBottom: 8 }}>
            <Descriptions.Item label={tr("ลูกค้า")} span={2}><Tag color="purple">{customer.code}</Tag>{customer.name}</Descriptions.Item>
            <Descriptions.Item label={tr("ชนิดใบ")} span={2}>
              <Radio.Group value={withVat ? "vat" : "none"} onChange={(e) => onVat(e.target.value === "vat" ? "inclusive" : "none")}>
                <Radio value="vat">{tr("ใบส่งสินค้า/ใบกำกับภาษี (มี VAT)")}</Radio>
                <Radio value="none">{tr("ใบส่งสินค้า (ไม่มี VAT)")}</Radio>
              </Radio.Group>
            </Descriptions.Item>
            <Descriptions.Item label={tr("ก่อน VAT")}>{baht(totals?.beforeVat)}</Descriptions.Item>
            <Descriptions.Item label={tr("VAT")}>{baht(totals?.vatAmount)}</Descriptions.Item>
            <Descriptions.Item label={tr("ยอดตั้งหนี้")} span={2}><b style={{ fontSize: 18 }}>{quoting ? "…" : baht(total)}</b></Descriptions.Item>
          </Descriptions>
          <Form form={form} layout="vertical" size="small">
            <Form.Item name="buyerName" label={tr("ชื่อผู้ซื้อ (บนใบ)")} rules={[{ required: withVat, whitespace: true, max: 250 }]}><Input /></Form.Item>
            <Space style={{ width: "100%" }} styles={{ item: { flex: 1 } }}>
              <Form.Item name="buyerTaxId" label={tr("เลขประจำตัวผู้เสียภาษี")} rules={[{ pattern: /^\d{13}$/, message: tr("13 หลัก") }]}><Input maxLength={13} /></Form.Item>
              <Form.Item name="buyerBranchNo" label={tr("สาขา (00000 = สำนักงานใหญ่)")}><Input maxLength={5} /></Form.Item>
            </Space>
            <Form.Item name="buyerAddress" label={tr("ที่อยู่")} rules={[{ required: withVat, whitespace: true, max: 500 }]}><Input.TextArea rows={2} /></Form.Item>
          </Form>
          <CreditPanel api={api} customer={customer} amount={quoting ? 0 : total} onState={setCredit} />
        </>
      )}
    </Modal>
  );
}
