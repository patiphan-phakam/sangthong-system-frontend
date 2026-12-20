"use client";
// ชิ้นส่วนร่วมของหน้าการเงิน (2026-12-15): แนบหลักฐาน (สลิป/เช็ค/ใบเสร็จ/ใบวางบิล), ดูไฟล์แนบ, หน้าต่างจ่ายเงิน (ใช้ทั้งหน้าเจ้าหนี้และใบวางบิล)
import { tr } from "@/app/lib/pif/i18n";
import { FileOutlined, PaperClipOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, Image, Input, InputNumber, message, Modal, Radio, Select, Space, Table, Typography, Upload } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { day, money, PAY_METHOD } from "@/app/lib/pif/labels";

const r2 = (v: number) => Math.round(v * 100) / 100;
export const PROOF_KIND: Record<string, string> = { slip: tr("สลิปโอน"), cheque: tr("รูปเช็ค"), receipt: tr("ใบเสร็จรับเงิน"), billing_note: tr("ใบวางบิล"), cn_doc: tr("เอกสาร CN"), wht_cert: tr("หนังสือรับรองหัก ณ ที่จ่าย"), refund_slip: tr("หลักฐานคืนเงิน"), signature: tr("ลายเซ็นผู้รับเงิน"), other: tr("อื่น ๆ") };

// ส่งไฟล์ขึ้นหลังสร้างเอกสารแล้ว (ต้องมี id ของเอกสารก่อน)
export async function uploadAttachments(api: any, entityType: string, entityId: string, kind: string, files: File[]) {
  let ok = 0;
  for (const f of files) {
    const fd = new FormData();
    fd.append("file", f);
    fd.append("entityType", entityType);
    fd.append("entityId", entityId);
    fd.append("kind", kind);
    try {
      await api.finance.post("/attachments", fd, { headers: { "Content-Type": "multipart/form-data" } });
      ok++;
    } catch (e: any) {
      message.error(tr("แนบ {0} ไม่สำเร็จ: {1}", f.name, e?.response?.data?.message || e.message));
    }
  }
  return ok;
}

// เลือกไฟล์ไว้ก่อน (ยังไม่ส่ง) — รูป/PDF ≤ 8 MB
export function ProofPicker({ value = [], onChange, max = 10 }: { value?: File[]; onChange?: (f: File[]) => void; max?: number }) {
  return (
    <Upload
      multiple
      accept="image/jpeg,image/png,image/webp,application/pdf"
      fileList={value.map((f, i) => ({ uid: String(i), name: f.name, status: "done" as const }))}
      beforeUpload={(f) => {
        if (f.size > 8 * 1024 * 1024) { message.error(tr("ไฟล์ {0} ใหญ่เกิน 8 MB", f.name)); return Upload.LIST_IGNORE; }
        if (value.length >= max) return Upload.LIST_IGNORE;
        onChange?.([...value, f as File]);
        return false;
      }}
      onRemove={(x) => onChange?.(value.filter((_, i) => String(i) !== x.uid))}
    >
      <Button icon={<UploadOutlined />}>{tr("เลือกรูป / PDF")}</Button>
    </Upload>
  );
}

// ไฟล์แนบของเอกสาร — ดึงผ่าน token (ลิงก์ตรงเปิดไม่ได้เพราะต้อง login)
function AttachmentThumb({ a }: { a: any }) {
  const api = usePif();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!api.ready) return;
    let u: string | undefined;
    api.finance.get(`/attachments/${a.id}/file`, { responseType: "blob" }).then((r) => { u = URL.createObjectURL(r.data); setUrl(u); }).catch(() => undefined);
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [api, a.id]);
  const label = `${tr(PROOF_KIND[a.kind] || a.kind)}${a.label ? ` (${a.label})` : ""} · ${a.uploadedBy} · ${dayjs(a.uploadedAt).format("DD/MM/YY HH:mm")}`;
  if (!url) return <Typography.Text type="secondary">{label}</Typography.Text>;
  return a.contentType === "application/pdf" ? (
    <a href={url} target="_blank" rel="noreferrer"><FileOutlined /> {label}</a>
  ) : (
    <Space direction="vertical" size={2}>
      <Image src={url} width={120} height={120} style={{ objectFit: "cover" }} alt={label} />
      <Typography.Text type="secondary" style={{ fontSize: 11 }}>{label}</Typography.Text>
    </Space>
  );
}

export function Attachments({ entityType, entityId, canUpload, kinds = ["slip", "cheque", "receipt", "other"], onChange }: { entityType: string; entityId: string; canUpload?: boolean; kinds?: string[]; onChange?: () => void }) {
  const api = usePif();
  const list = useLoad<any[]>(() => (api.ready ? api.finance.get("/attachments", { params: { entityType, entityId } }) : null), [api, entityType, entityId]);
  const [files, setFiles] = useState<File[]>([]);
  const [kind, setKind] = useState(kinds[0]);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const n = await uploadAttachments(api, entityType, entityId, kind, files);
    setBusy(false);
    if (n) { message.success(tr("แนบแล้ว {0} ไฟล์", n)); setFiles([]); list.reload(); onChange?.(); }
  };
  return (
    <div>
      <Space wrap size={12} style={{ marginBottom: 8 }}>
        {(list.data || []).map((a) => <AttachmentThumb key={a.id} a={a} />)}
        {!list.loading && !list.data?.length && <Typography.Text type="secondary">{tr("ยังไม่มีไฟล์แนบ")}</Typography.Text>}
      </Space>
      {canUpload && (
        <Space wrap align="start">
          <Select value={kind} onChange={setKind} style={{ width: 160 }} options={kinds.map((k) => ({ value: k, label: tr(PROOF_KIND[k] || k) }))} />
          <ProofPicker value={files} onChange={setFiles} />
          <Button type="primary" icon={<PaperClipOutlined />} disabled={!files.length} loading={busy} onClick={send}>{tr("แนบ")}</Button>
        </Space>
      )}
    </div>
  );
}

// ---------- หน้าต่างจ่ายเงิน ----------
export interface PayItem { id: string; invoiceNo: string; dueDate?: string; remaining: number; amount?: number }
export function PayModal({ open, supplierId, supplierName, items, billingNoteId, title, onClose, onDone }: { open: boolean; supplierId?: string; supplierName?: string; items: PayItem[]; billingNoteId?: string; title?: string; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const alloc = Form.useWatch("alloc", form) || {};
  const method = Form.useWatch("method", form);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      form.setFieldsValue({ method: "transfer", paidAt: dayjs(), note: undefined, alloc: Object.fromEntries(items.map((c) => [c.id, c.amount ?? c.remaining])) });
      setFiles([]);
    }
  }, [open, items, form]);
  const total = r2(items.reduce((s, c) => s + (Number(alloc[c.id]) || 0), 0));
  const pay = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    const body = {
      method: v.method, amount: total, paidAt: v.paidAt ? dayjs(v.paidAt).toISOString() : undefined, note: v.note, supplierId, billingNoteId,
      allocations: items.map((c) => ({ payableId: c.id, amount: Number(v.alloc?.[c.id]) || 0 })).filter((a) => a.amount > 0),
    };
    const p = await run<any>(api.finance.post("/payments", body), tr("บันทึกจ่าย {0} แล้ว", money(total)));
    if (p && files.length) await uploadAttachments(api, "payment", p.id, v.method === "cheque" ? "cheque" : v.method === "transfer" ? "slip" : "receipt", files);
    setBusy(false);
    if (p) onDone();
  };
  return (
    <Modal title={title || tr("จ่ายเงิน · {0}", supplierName || "")} open={open} width={780} okText={tr("ยืนยันจ่าย {0}", money(total))} cancelText={tr("ยกเลิก")} onOk={pay} confirmLoading={busy} onCancel={onClose} destroyOnClose>
      <Form form={form} layout="vertical">
        <Space wrap>
          <Form.Item name="method" label={tr("วิธีจ่าย")}>
            <Radio.Group optionType="button" options={Object.entries(PAY_METHOD).map(([k, v]) => ({ value: k, label: v }))} />
          </Form.Item>
          <Form.Item name="paidAt" label={tr("วันที่จ่าย")}>
            <DatePicker format="DD/MM/YYYY" />
          </Form.Item>
        </Space>
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          dataSource={items}
          columns={[
            { title: "Invoice", dataIndex: "invoiceNo" },
            { title: tr("ครบกำหนด"), dataIndex: "dueDate", render: (v) => (v ? day(v) : "-") },
            { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: money },
            {
              title: tr("จ่ายครั้งนี้"),
              render: (_, c: PayItem) => (
                <Form.Item name={["alloc", c.id]} style={{ margin: 0 }} rules={[{ validator: (_, v) => (Number(v) > Number(c.remaining) + 0.005 ? Promise.reject(tr("เกินยอดค้าง")) : Promise.resolve()) }]}>
                  <InputNumber min={0} max={Number(c.remaining)} style={{ width: 140 }} />
                </Form.Item>
              ),
            },
          ]}
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={3} align="right"><b>{tr("รวมจ่าย")}</b></Table.Summary.Cell>
              <Table.Summary.Cell index={1}><b>{money(total)}</b></Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />
        <Form.Item name="note" label={tr("หมายเหตุ (เลขที่โอน / เลขเช็ค)")} style={{ marginTop: 12 }}>
          <Input />
        </Form.Item>
        <Form.Item label={method === "cheque" ? tr("รูปเช็ค / ใบเสร็จ") : method === "transfer" ? tr("สลิปโอน") : tr("ใบเสร็จรับเงิน")} extra={tr("แนบได้ภายหลังที่ประวัติการจ่าย")}>
          <ProofPicker value={files} onChange={setFiles} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
