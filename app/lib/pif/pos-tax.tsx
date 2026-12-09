"use client";
// ใบกำกับภาษีเต็มรูป (service sales): ฟอร์มข้อมูลผู้ซื้อ (ดึงจากลูกค้าใน master-data ได้) + เปิดหน้าพิมพ์ A4
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Form, Input, Modal, Space, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { run } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";

export const openTaxInvoice = (id: string) => window.open(`/print/pos-tax-invoice/${id}`, "_blank", "width=900,height=1000");

const addrText = (a: any) => [a.line1, a.line2, a.subdistrict, a.district, a.province, a.postcode].filter(Boolean).join(" ");

// ออกใบกำกับภาษีเต็มรูปจากบิลที่ชำระแล้ว — มีลูกค้าในบิล = เติมชื่อนิติบุคคล/เลขภาษี/สาขา/ที่อยู่ (ใบกำกับ > สำนักงาน > ที่อยู่แรก) ให้
export function TaxInvoiceModal({ api, sale, open, onClose, onIssued }: { api: any; sale: any; open: boolean; onClose: () => void; onIssued?: (ti: any) => void }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open || !sale) return;
    form.resetFields();
    form.setFieldsValue({ buyerName: sale.customerName || "" });
    // โฟกัสชื่อผู้ซื้อหลัง modal เปิดเสร็จ (autoFocus ไม่ติดเมื่อมี modal อื่นค้างอยู่)
    setTimeout(() => form.getFieldInstance("buyerName")?.focus?.(), 150);
    if (!sale.customerId) return;
    api.master.get(`/customers/${sale.customerId}`).then((r: any) => {
      const p = r.data?.party || {};
      const addrs = p.addresses || [];
      const a = addrs.find((x: any) => x.kind === "billing") || addrs.find((x: any) => x.kind === "office") || addrs[0];
      form.setFieldsValue({ buyerName: p.legalName || sale.customerName || "", buyerTaxId: p.taxId || "", buyerBranchNo: p.branchNo || "", buyerAddress: a ? addrText(a) : "" });
    }).catch(() => null);
  }, [open, sale, api, form]);
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    const r = await run<any>(api.sales.post(`/sales/${sale.id}/tax-invoice`, { ...v, customerId: sale.customerId || undefined }), tr("ออกใบกำกับภาษีแล้ว"));
    setBusy(false);
    if (!r) return;
    onIssued?.(r);
    openTaxInvoice(r.id);
    onClose();
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={submit} confirmLoading={busy} okText={tr("ออกใบกำกับภาษี")} title={tr("ใบกำกับภาษีเต็มรูป — บิล {0}", sale?.docNo || "")} destroyOnClose>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ยอด รายการ และ VAT มาจากบิลนี้ · ออกแล้วแก้ไม่ได้ — ถ้าผิดให้ผู้มีสิทธิ์ยกเลิกแล้วออกใหม่ (เลขใหม่)")} />
      <Form form={form} layout="vertical">
        <Form.Item name="buyerName" label={tr("ชื่อผู้ซื้อ (บุคคล/นิติบุคคล)")} rules={[{ required: true, whitespace: true, max: 250 }]}><Input autoFocus /></Form.Item>
        <Space.Compact block>
          <Form.Item name="buyerTaxId" label={tr("เลขประจำตัวผู้เสียภาษี")} style={{ flex: 2 }} rules={[{ pattern: /^[\d-\s]{0,17}$/, message: tr("ตัวเลข 13 หลัก") }]}><Input inputMode="numeric" placeholder={tr("ว่างได้ถ้าผู้ซื้อไม่ได้จดทะเบียน VAT")} /></Form.Item>
          <Form.Item name="buyerBranchNo" label={tr("สาขา (00000 = สำนักงานใหญ่)")} style={{ flex: 1 }} rules={[{ pattern: /^\d{0,5}$/, message: tr("ตัวเลขไม่เกิน 5 หลัก") }]}><Input inputMode="numeric" /></Form.Item>
        </Space.Compact>
        <Form.Item name="buyerAddress" label={tr("ที่อยู่ผู้ซื้อ")} rules={[{ required: true, whitespace: true, max: 500 }]}><Input.TextArea rows={3} /></Form.Item>
      </Form>
    </Modal>
  );
}

// รายการใบกำกับเต็มรูปของบิล (ในหน้ารายละเอียดบิล): พิมพ์ / ยกเลิก (สิทธิ์ sale.void) / ออกใหม่
export function TaxInvoiceList({ api, sale, canVoid, onChanged }: { api: any; sale: any; canVoid: boolean; onChanged: () => void }) {
  const [issue, setIssue] = useState(false);
  const list: any[] = sale?.taxInvoices || [];
  const active = list.find((t) => t.status === "issued");
  const voidTi = (t: any) => {
    let reason = "";
    Modal.confirm({
      title: tr("ยกเลิกใบกำกับภาษี {0}", t.docNo),
      content: <Input.TextArea autoFocus rows={2} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />,
      okText: tr("ยกเลิกใบกำกับ"), okButtonProps: { danger: true },
      onOk: async () => { if (!reason.trim()) throw new Error("reason"); if (await run(api.sales.post(`/tax-invoices/${t.id}/void`, { reason }), tr("ยกเลิกแล้ว"))) onChanged(); },
    });
  };
  return (
    <div>
      {list.map((t) => (
        <div key={t.id} style={{ marginBottom: 6 }}>
          <Space wrap>
            <b>{t.docNo}</b>
            {t.status === "voided" ? <Tag color="red">{tr("ยกเลิก")}</Tag> : <Tag color="green">{tr("ใช้อยู่")}</Tag>}
            <span>{t.buyerName}{t.buyerTaxId ? ` · ${t.buyerTaxId}` : ""}</span>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateTime(t.issuedAt)} · {t.issuedBy}</Typography.Text>
            <Button size="small" onClick={() => openTaxInvoice(t.id)}>{tr("พิมพ์")}</Button>
            {t.status === "issued" && canVoid && <Button size="small" danger onClick={() => voidTi(t)}>{tr("ยกเลิก")}</Button>}
          </Space>
          {t.status === "voided" && t.voidReason && <div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("เหตุผล")}: {t.voidReason} ({t.voidedBy})</Typography.Text></div>}
        </div>
      ))}
      {sale?.status === "paid" && sale?.vatMode !== "none" && !active && <Button size="small" type="dashed" onClick={() => setIssue(true)}>{tr("ออกใบกำกับภาษีเต็มรูป")}</Button>}
      {sale?.vatMode === "none" && <Typography.Text type="secondary">{tr("บิลไม่มี VAT — ออกใบกำกับภาษีไม่ได้")}</Typography.Text>}
      <TaxInvoiceModal api={api} sale={sale} open={issue} onClose={() => setIssue(false)} onIssued={onChanged} />
    </div>
  );
}
