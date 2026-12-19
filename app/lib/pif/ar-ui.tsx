"use client";
// ชิ้นส่วนร่วมของหน้าลูกหนี้ (ช่วงที่ 1): ป้ายสถานะ, หน้าต่างรับเงิน (ตัดบิลเก่าสุดก่อน แก้ยอดรายบิลได้), หน้าต่างดู/ยืนยันการรับเงิน
// API: service finance `/ar/*` — คนบันทึกกับคนยืนยันต้องเป็นคนละคน (API ตรวจเอง)
import { tr } from "@/app/lib/pif/i18n";
import { CheckOutlined, CloseOutlined, PrinterOutlined, StopOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Popconfirm, Radio, Space, Table, Tag, Typography, message } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { Attachments, ProofPicker, uploadAttachments } from "@/app/lib/pif/finance-ui";

const r2 = (v: number) => Math.round(v * 100) / 100;

// ผู้ยืนยันของเงินสดหน้าร้าน (ตัดทันที) ส่งมาเป็นค่าระบบ
export const confirmerLabel = (v?: string | null) => (v === "auto:cash_counter" ? tr("ออกทันที (เงินสดหน้าร้าน)") : v || "");
export const AR_METHOD: Record<string, string> = { cash_driver: tr("เงินสดคนขับ"), transfer: tr("โอน + สลิป"), cheque: tr("เช็ค"), cash_counter: tr("เงินสดหน้าร้าน") };
export const RECEIPT_STATUS: Record<string, { label: string; color: string }> = {
  recorded: { label: tr("รอยืนยัน"), color: "gold" },
  confirmed: { label: tr("ยืนยันแล้ว"), color: "green" },
  rejected: { label: tr("ไม่ผ่าน"), color: "red" },
  cancelled: { label: tr("ยกเลิก (ก่อนยืนยัน)"), color: "default" },
  void: { label: tr("ยกเลิกใบเสร็จ"), color: "volcano" },
};
export const INVOICE_STATUS: Record<string, { label: string; color: string }> = {
  open: { label: tr("ค้าง"), color: "orange" },
  partial: { label: tr("ชำระบางส่วน"), color: "gold" },
  paid: { label: tr("ชำระครบ"), color: "green" },
  void: { label: tr("ยกเลิก"), color: "default" },
};
export const AR_SOURCE: Record<string, string> = { opening: tr("ยกมา MemberSoft"), core_bill: tr("บิลส่ง"), pos: tr("หน้าร้าน"), web: tr("เว็บ"), manual: tr("ตั้งเอง") };
const PROOF_OF: Record<string, string | undefined> = { transfer: "slip", cheque: "cheque" };

type Inv = { id: string; docNo: string; billDate: string; dueDate: string; remaining: number; kind: string; daysOver: number };

// ตัดเก่าสุดก่อน (ครบกำหนด → วันที่บิล → เลขที่) — ตรงกับที่ API ทำเมื่อไม่ส่ง plan
function oldestFirst(amount: number, invs: Inv[]) {
  const out: Record<string, number> = {};
  let left = r2(amount);
  for (const x of [...invs].sort((a, b) => dayjs(a.dueDate).diff(dayjs(b.dueDate)) || dayjs(a.billDate).diff(dayjs(b.billDate)) || a.docNo.localeCompare(b.docNo))) {
    if (left <= 0) break;
    const take = r2(Math.min(left, x.remaining));
    out[x.id] = take;
    left = r2(left - take);
  }
  return out;
}

// บันทึกรับเงิน 1 ครั้ง ของร้านเดียว — แนบสลิป/เช็คได้เลย (ส่งหลังบันทึก)
export function ReceiveModal({ open, customerCode, customerName, invoices, onClose, onDone }: { open: boolean; customerCode?: string; customerName?: string; invoices: Inv[]; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const bills = useMemo(() => invoices.filter((i) => i.kind === "bill" && i.remaining > 0), [invoices]);
  const total = r2(bills.reduce((s, i) => s + i.remaining, 0));
  const [plan, setPlan] = useState<Record<string, number>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const method = Form.useWatch("method", form);
  const amount = Number(Form.useWatch("amount", form) || 0);
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ method: "cash_driver", amount: total, receivedAt: dayjs() });
    setPlan(oldestFirst(total, bills));
    setFiles([]);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const planSum = r2(Object.values(plan).reduce((s, v) => s + (Number(v) || 0), 0));
  const submit = async () => {
    const v = await form.validateFields();
    if (Math.abs(planSum - Number(v.amount)) > 0.005) return message.error(tr("ยอดตัดรวม {0} ไม่เท่ากับยอดรับ {1}", money(planSum), money(v.amount)));
    setBusy(true);
    const body = {
      customerCode, method: v.method, amount: Number(v.amount), receivedAt: v.receivedAt?.toISOString(), ref: v.ref, note: v.note,
      chequeBank: v.chequeBank, chequeNo: v.chequeNo, chequeDate: v.chequeDate?.format("YYYY-MM-DD"),
      plan: Object.entries(plan).filter(([, a]) => Number(a) > 0).map(([invoiceId, a]) => ({ invoiceId, amount: Number(a) })),
    };
    const r = await run<any>(api.finance.post("/ar/receipts", body));
    if (r && files.length && PROOF_OF[v.method]) await uploadAttachments(api, "ar_receipt", r.id, PROOF_OF[v.method]!, files);
    setBusy(false);
    if (r) {
      if (r.status === "confirmed") message.success(tr("ออกใบเสร็จ {0} แล้ว — ตัดหนี้ทันที (เงินสดหน้าร้าน)", r.no));
      else message.success(tr("บันทึก {0} แล้ว — รอผู้ยืนยันเงินเข้า", r.draftNo));
      if (r.overlap?.length) message.warning(tr("มีรายการอื่นที่รอยืนยันและตัดบิลเดียวกัน: {0}", r.overlap.join(", ")), 8);
      onDone();
    }
  };
  return (
    <Modal title={tr("รับเงิน — {0}", customerName || customerCode || "")} open={open} onCancel={onClose} onOk={submit} okText={tr("บันทึกรับเงิน")} confirmLoading={busy} width={860} zIndex={1100} destroyOnClose>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("เงินสดหน้าร้าน = ออกใบเสร็จและตัดหนี้ทันที · ช่องทางอื่นหนี้ยังไม่ถูกตัด จนกว่าผู้ยืนยันเงินเข้า (คนละคนกับผู้บันทึก) กดยืนยัน")} />
      <Form form={form} layout="vertical">
        <Space wrap align="start">
          <Form.Item name="method" label={tr("ช่องทาง")} rules={[{ required: true }]}>
            <Radio.Group optionType="button" options={Object.entries(AR_METHOD).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Form.Item name="amount" label={tr("ยอดรับ (บาท)")} rules={[{ required: true }]}>
            <InputNumber min={0.01} max={total} step={100} style={{ width: 160 }} onChange={(x) => setPlan(oldestFirst(Number(x || 0), bills))} />
          </Form.Item>
          <Form.Item name="receivedAt" label={tr("วันเวลารับ")} rules={[{ required: true }]}>
            <DatePicker showTime format="DD/MM/YYYY HH:mm" disabledDate={(d) => d.isAfter(dayjs().endOf("day"))} />
          </Form.Item>
          <Form.Item name="ref" label={method === "transfer" ? tr("เลขอ้างอิงสลิป") : tr("อ้างอิง (รอบส่ง ฯลฯ)")}>
            <Input maxLength={100} style={{ width: 200 }} />
          </Form.Item>
        </Space>
        {method === "cheque" && (
          <Space wrap>
            <Form.Item name="chequeBank" label={tr("ธนาคาร")} rules={[{ required: true }]}><Input maxLength={100} /></Form.Item>
            <Form.Item name="chequeNo" label={tr("เลขที่เช็ค")} rules={[{ required: true }]}><Input maxLength={30} /></Form.Item>
            <Form.Item name="chequeDate" label={tr("วันที่เช็ค")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
          </Space>
        )}
        {PROOF_OF[method] && (
          <Form.Item label={method === "transfer" ? tr("สลิปโอน (ต้องมีก่อนยืนยัน)") : tr("รูปเช็ค (ต้องมีก่อนยืนยัน)")}>
            <ProofPicker value={files} onChange={setFiles} />
          </Form.Item>
        )}
        <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={1} maxLength={500} /></Form.Item>
      </Form>
      <Typography.Text>{tr("ตัดบิล (เก่าสุดก่อน — แก้ยอดรายบิลได้)")} · {tr("ตัดรวม")} <b style={{ color: Math.abs(planSum - amount) > 0.005 ? "#cf1322" : undefined }}>{money(planSum)}</b> / {money(amount)}</Typography.Text>
      <Table
        size="small" rowKey="id" pagination={false} scroll={{ y: 260 }} dataSource={bills} style={{ marginTop: 6 }}
        columns={[
          { title: tr("เลขที่"), dataIndex: "docNo" },
          { title: tr("วันที่บิล"), dataIndex: "billDate", render: day },
          { title: tr("ครบกำหนด"), dataIndex: "dueDate", render: (v, r) => <span style={{ color: r.daysOver > 0 ? "#cf1322" : undefined }}>{day(v)}{r.daysOver > 0 ? ` (+${r.daysOver})` : ""}</span> },
          { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: money },
          { title: tr("ตัด"), align: "right", render: (_, r) => <InputNumber size="small" min={0} max={r.remaining} value={plan[r.id] || 0} onChange={(x) => setPlan({ ...plan, [r.id]: r2(Number(x || 0)) })} style={{ width: 130 }} /> },
        ]}
      />
    </Modal>
  );
}

// ดูการรับเงิน 1 รายการ + ปุ่มตามสิทธิ์/สถานะ (ยืนยัน · ไม่ผ่าน · ยกเลิก · ยกเลิกใบเสร็จ · พิมพ์)
export function ReceiptModal({ id, onClose, onChange }: { id?: string; onClose: () => void; onChange: () => void }) {
  const api = usePif();
  const { can, username } = usePerms("finance");
  const r = useLoad<any>(() => (api.ready && id ? api.finance.get(`/ar/receipts/${id}`) : null), [api, id]);
  const [reason, setReason] = useState("");
  const x = r.data;
  const act = async (path: string, body: any, ok: string) => {
    if (await run(api.finance.post(`/ar/receipts/${id}/${path}`, body), ok)) { setReason(""); r.reload(); onChange(); }
  };
  const mine = x?.recordedBy === username;
  return (
    <Modal title={x ? `${x.no || x.draftNo} · ${x.customerName}` : tr("การรับเงิน")} open={!!id} onCancel={onClose} footer={null} width={820} zIndex={1100} destroyOnClose>
      {x && (
        <>
          <Descriptions size="small" column={2} bordered>
            <Descriptions.Item label={tr("สถานะ")}><Tag color={RECEIPT_STATUS[x.status]?.color}>{RECEIPT_STATUS[x.status]?.label}</Tag></Descriptions.Item>
            <Descriptions.Item label={tr("ยอด")}><b>{money(x.amount)}</b> · {AR_METHOD[x.method]}</Descriptions.Item>
            <Descriptions.Item label={tr("รับเมื่อ")}>{dateTime(x.receivedAt)}</Descriptions.Item>
            <Descriptions.Item label={tr("อ้างอิง")}>{x.ref || "-"}</Descriptions.Item>
            {x.method === "cheque" && <Descriptions.Item label={tr("เช็ค")} span={2}>{x.chequeBank} · {x.chequeNo} · {day(x.chequeDate)}</Descriptions.Item>}
            <Descriptions.Item label={tr("บันทึกโดย")}>{x.recordedBy} · {dateTime(x.recordedAt)}</Descriptions.Item>
            <Descriptions.Item label={tr("ยืนยัน/ตัดสินโดย")}>{x.confirmedBy ? `${confirmerLabel(x.confirmedBy)} · ${dateTime(x.confirmedAt)}` : x.status === "rejected" ? dateTime(x.confirmedAt) : "-"}</Descriptions.Item>
            {x.rejectReason && <Descriptions.Item label={tr("เหตุที่ไม่ผ่าน")} span={2}>{x.rejectReason}</Descriptions.Item>}
            {x.voidReason && <Descriptions.Item label={tr("เหตุที่ยกเลิก")} span={2}>{x.voidReason}{x.voidedBy ? ` (${x.voidedBy} · ${dateTime(x.voidedAt)})` : ""}</Descriptions.Item>}
            {x.note && <Descriptions.Item label={tr("หมายเหตุ")} span={2}>{x.note}</Descriptions.Item>}
          </Descriptions>
          <Table
            size="small" rowKey="invoiceId" pagination={false} style={{ marginTop: 12 }} dataSource={x.planDetail}
            columns={[
              { title: tr("บิล"), dataIndex: "docNo" },
              { title: tr("วันที่บิล"), dataIndex: "billDate", render: day },
              { title: tr("ครบกำหนด"), dataIndex: "dueDate", render: day },
              { title: tr("ยอดบิล"), dataIndex: "invoiceAmount", align: "right", render: money },
              { title: tr("ค้างตอนนี้"), dataIndex: "remaining", align: "right", render: money },
              { title: tr("ตัด"), dataIndex: "amount", align: "right", render: (v) => <b>{money(v)}</b> },
            ]}
          />
          <Typography.Title level={5} style={{ marginTop: 12 }}>{tr("หลักฐาน")}</Typography.Title>
          <Attachments entityType="ar_receipt" entityId={x.id} kinds={x.method === "cheque" ? ["cheque", "slip", "other"] : ["slip", "cheque", "other"]} canUpload={can("ar.receipt.create") && ["recorded", "confirmed"].includes(x.status)} onChange={() => { r.reload(); onChange(); }} />
          <Space wrap style={{ marginTop: 16 }}>
            {x.status === "recorded" && can("ar.receipt.confirm") && !mine && (
              <Popconfirm title={tr("ยืนยันว่าเงินเข้าแล้ว — ตัดหนี้และออกใบเสร็จ?")} onConfirm={() => act("confirm", {}, tr("ยืนยันแล้ว"))}>
                <Button type="primary" icon={<CheckOutlined />}>{tr("ยืนยันเงินเข้า")}</Button>
              </Popconfirm>
            )}
            {x.status === "recorded" && mine && can("ar.receipt.confirm") && <Typography.Text type="secondary">{tr("รายการที่คุณบันทึกเอง ต้องให้อีกคนยืนยัน")}</Typography.Text>}
            {(x.status === "recorded" || x.status === "confirmed") && (
              <Input placeholder={tr("เหตุผล (ไม่ผ่าน / ยกเลิก)")} value={reason} onChange={(e) => setReason(e.target.value)} style={{ width: 260 }} maxLength={500} />
            )}
            {x.status === "recorded" && can("ar.receipt.confirm") && !mine && (
              <Button danger icon={<CloseOutlined />} disabled={!reason.trim()} onClick={() => act("reject", { reason }, tr("บันทึกว่าไม่ผ่านแล้ว"))}>{tr("ไม่ผ่าน")}</Button>
            )}
            {x.status === "recorded" && (mine || can("ar.receipt.confirm")) && (
              <Button icon={<StopOutlined />} onClick={() => act("cancel", { reason }, tr("ยกเลิกแล้ว"))}>{tr("ยกเลิกรายการ")}</Button>
            )}
            {x.status === "confirmed" && can("ar.receipt.void") && (
              <Popconfirm title={tr("ยกเลิกใบเสร็จนี้? หนี้จะกลับเป็นค้าง")} onConfirm={() => act("void", { reason }, tr("ยกเลิกใบเสร็จแล้ว"))} disabled={!reason.trim()}>
                <Button danger disabled={!reason.trim()}>{tr("ยกเลิกใบเสร็จ")}</Button>
              </Popconfirm>
            )}
            {x.no && <Button icon={<PrinterOutlined />} href={`/print/ar-receipt/${x.id}`} target="_blank">{tr("พิมพ์ใบเสร็จ")}</Button>}
          </Space>
        </>
      )}
    </Modal>
  );
}
