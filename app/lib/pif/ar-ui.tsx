"use client";
// ชิ้นส่วนร่วมของหน้าลูกหนี้: ป้ายสถานะ, หน้าต่างรับเงิน (ตัดบิลเก่าสุดก่อน แก้ยอดรายบิลได้ · หัก ณ ที่จ่าย · รับเกิน = เงินล่วงหน้า), ดู/ยืนยันการรับเงิน + เช็คคืน
// ช่วงที่ 2: หักเครดิต / ขอคืนเงิน (พี่แจ็คอนุมัติ) / ปัดเศษ-หนี้สูญ / ดูเอกสารตัดหนี้ (AJ)
// API: service finance `/ar/*` — คนบันทึกกับคนยืนยันต้องเป็นคนละคน (API ตรวจเอง)
import { tr } from "@/app/lib/pif/i18n";
import { CheckOutlined, CloseOutlined, PrinterOutlined, ReloadOutlined, StopOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Popconfirm, Radio, Space, Table, Tag, Typography, message } from "antd";
import dayjs from "dayjs";
import React, { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money } from "@/app/lib/pif/labels";
import { Attachments, ProofPicker, uploadAttachments } from "@/app/lib/pif/finance-ui";
import { LoadState } from "@/app/lib/pif/load-state";
import { UI } from "@/config/theme";

const r2 = (v: number) => Math.round(v * 100) / 100;
const same = (a: number, b: number) => Math.abs(a - b) < 0.005;

// บรรทัด "ใช้แล้ว x / ต้องได้ y" — เขียวเมื่อเท่ากัน แดงเมื่อเกิน ส้มเมื่อยังขาด (บอกเป็นคำ ไม่พึ่งสีอย่างเดียว)
function Tally({ label, got, need, allowUnder }: { label: string; got: number; need: number; allowUnder?: boolean }) {
  const over = got > need + 0.005, under = !allowUnder && got < need - 0.005;
  const color = over ? UI.danger : under ? UI.warning : UI.success;
  const note = over ? tr("เกิน {0}", money(r2(got - need))) : under ? tr("ขาดอีก {0}", money(r2(need - got))) : tr("ครบ");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "baseline", margin: "12px 0 6px" }}>
      <Typography.Text strong>{label}</Typography.Text>
      <span style={{ fontVariantNumeric: "tabular-nums" }}><b style={{ color }}>{money(got)}</b> / {money(need)}</span>
      <Typography.Text style={{ color, fontSize: 12 }}>{note}</Typography.Text>
    </div>
  );
}

// ช่องเหตุผล + ปุ่มที่ต้องใช้เหตุผล — รวมไว้กล่องเดียว ให้เห็นว่าปุ่มไหนต้องกรอกก่อน
function ReasonBox({ value, onChange, hint, children }: { value: string; onChange: (v: string) => void; hint: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: 16, padding: 12, border: `1px solid ${UI.border}`, borderRadius: 8 }}>
      <Typography.Text type="secondary" style={{ display: "block", marginBottom: 6, fontSize: 12 }}>{hint}</Typography.Text>
      <Input.TextArea rows={2} maxLength={500} placeholder={tr("เหตุผล")} value={value} onChange={(e) => onChange(e.target.value)} />
      <Space wrap style={{ marginTop: 8 }}>{children}</Space>
    </div>
  );
}

// ผู้ยืนยันของเงินสดหน้าร้าน (ตัดทันที) ส่งมาเป็นค่าระบบ
export const confirmerLabel = (v?: string | null) => (v === "auto:cash_counter" ? tr("ออกทันที (เงินสดหน้าร้าน)") : v || "");
export const AR_METHOD: Record<string, string> = { cash_driver: tr("เงินสดคนขับ"), transfer: tr("โอน + สลิป"), cheque: tr("เช็ค"), cash_counter: tr("เงินสดหน้าร้าน") };
export const RECEIPT_STATUS: Record<string, { label: string; color: string }> = {
  recorded: { label: tr("รอยืนยัน"), color: "gold" },
  confirmed: { label: tr("ยืนยันแล้ว"), color: "green" },
  rejected: { label: tr("ไม่ผ่าน"), color: "red" },
  cancelled: { label: tr("ยกเลิก (ก่อนยืนยัน)"), color: "default" },
  void: { label: tr("ยกเลิกใบเสร็จ"), color: "volcano" },
  bounced: { label: tr("เช็คคืน"), color: "magenta" },
};
export const INVOICE_STATUS: Record<string, { label: string; color: string }> = {
  open: { label: tr("ค้าง"), color: "orange" },
  partial: { label: tr("ชำระบางส่วน"), color: "gold" },
  paid: { label: tr("ชำระครบ"), color: "green" },
  void: { label: tr("ยกเลิก"), color: "default" },
};
export const AR_SOURCE: Record<string, string> = {
  opening: tr("ยกมา MemberSoft"), core_bill: tr("บิลส่ง"), pos: tr("หน้าร้าน"), web: tr("เว็บ"), manual: tr("ตั้งเอง"),
  advance: tr("เงินรับล่วงหน้า"), cheque_return: tr("หนี้เช็คคืน"), returns_cn: tr("CN ลูกค้า (ระบบคืน)"), pos_return: tr("รับคืนหน้าร้าน"),
};
export const SETTLE_KIND: Record<string, string> = { credit_apply: tr("หักเครดิต"), refund: tr("คืนเงิน"), writeoff: tr("หนี้สูญ"), rounding: tr("ปัดเศษ"), bounce: tr("เช็คคืน (ตัดเงินล่วงหน้า)") };
export const SETTLE_STATUS: Record<string, { label: string; color: string }> = {
  requested: { label: tr("รออนุมัติ"), color: "gold" }, done: { label: tr("ทำแล้ว"), color: "green" }, rejected: { label: tr("ไม่อนุมัติ / ยกเลิกคำขอ"), color: "red" }, void: { label: tr("ยกเลิก"), color: "default" },
};
const REFUND_METHOD: Record<string, string> = { transfer: tr("โอน"), cash: tr("เงินสด"), cheque: tr("เช็ค") };
const PROOF_OF: Record<string, string | undefined> = { transfer: "slip", cheque: "cheque" };

type Inv = { id: string; docNo: string; billDate: string; dueDate: string; remaining: number; kind: string; daysOver: number; source?: string };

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
  const [manual, setManual] = useState(false); // ติ๊กเลือกบิลเอง = เปลี่ยนยอดรับแล้วไม่จัดสรรใหม่ (SRC-0115 ข้อ 9)
  const [files, setFiles] = useState<File[]>([]);
  const [whtFiles, setWhtFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const method = Form.useWatch("method", form);
  const amount = Number(Form.useWatch("amount", form) || 0);
  const wht = Number(Form.useWatch("whtAmount", form) || 0);
  const cut = r2(amount + wht); // ยอดตัดหนี้ = รับ + หัก ณ ที่จ่าย
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ method: "cash_driver", amount: total, receivedAt: dayjs() });
    setPlan(oldestFirst(total, bills));
    setManual(false);
    setFiles([]);
    setWhtFiles([]);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const planSum = r2(Object.values(plan).reduce((s, v) => s + (Number(v) || 0), 0));
  const advance = r2(cut - planSum);
  const today = dayjs().format("YYYY-MM-DD");
  const balance = total, overdue = r2(bills.filter((b) => b.daysOver > 0).reduce((s, b) => s + b.remaining, 0));
  const tick = (ids: string[]) => { setManual(true); setPlan(Object.fromEntries(bills.filter((b) => ids.includes(b.id)).map((b) => [b.id, b.remaining]))); };
  const payFull = () => form.setFieldsValue({ amount: r2(planSum - wht) > 0 ? r2(planSum - wht) : planSum });
  const submit = async () => {
    const v = await form.validateFields();
    if (planSum > cut + 0.005) return message.error(tr("ยอดตัดรวม {0} เกินยอดรับ + หัก ณ ที่จ่าย {1}", money(planSum), money(cut)));
    setBusy(true);
    const body = {
      customerCode, method: v.method, amount: Number(v.amount), whtAmount: Number(v.whtAmount || 0), receivedAt: v.receivedAt?.toISOString(), ref: v.ref, note: v.note,
      chequeBank: v.chequeBank, chequeNo: v.chequeNo, chequeDate: v.chequeDate?.format("YYYY-MM-DD"),
      plan: Object.entries(plan).filter(([, a]) => Number(a) > 0).map(([invoiceId, a]) => ({ invoiceId, amount: Number(a) })),
    };
    const r = await run<any>(api.finance.post("/ar/receipts", body));
    if (r && files.length && PROOF_OF[v.method]) await uploadAttachments(api, "ar_receipt", r.id, PROOF_OF[v.method]!, files);
    if (r && whtFiles.length) await uploadAttachments(api, "ar_receipt", r.id, "wht_cert", whtFiles);
    setBusy(false);
    if (r) {
      if (r.status === "confirmed") message.success(tr("ออกใบเสร็จ {0} แล้ว — ตัดหนี้ทันที (เงินสดหน้าร้าน)", r.no));
      else message.success(tr("บันทึก {0} แล้ว — รอผู้ยืนยันเงินเข้า", r.draftNo));
      if (r.advance > 0) message.info(tr("ส่วนที่เกินบิล {0} บาท จะเป็นเงินรับล่วงหน้าของร้าน (ใช้หักบิลถัดไป หรือขอคืนเงิน)", money(r.advance)), 8);
      if (r.overlap?.length) message.warning(tr("มีรายการอื่นที่รอยืนยันและตัดบิลเดียวกัน: {0}", r.overlap.join(", ")), 8);
      onDone();
    }
  };
  return (
    <Modal title={tr("รับเงิน — {0}", customerName || customerCode || "")} open={open} onCancel={onClose} onOk={submit} okText={tr("บันทึกรับเงิน")} okButtonProps={{ disabled: planSum > cut + 0.005 }} confirmLoading={busy} width={860} zIndex={1100} destroyOnClose>
      <Alert
        type="info" showIcon style={{ marginBottom: 12 }}
        message={method === "cash_counter" && !wht ? tr("เงินสดหน้าร้าน — ออกใบเสร็จและตัดหนี้ทันทีเมื่อบันทึก") : tr("บันทึกแล้วหนี้ยังไม่ถูกตัด — รอผู้ยืนยันเงินเข้า (คนละคนกับผู้บันทึก)")}
        description={tr("รับเกินยอดบิล = เงินรับล่วงหน้าของร้าน")}
      />
      <Space size={24} wrap style={{ marginBottom: 8 }}>
        <span>{tr("ยอดค้างทั้งหมด")} <b style={{ fontVariantNumeric: "tabular-nums" }}>{money(balance)}</b> ({tr("{0} บิล", bills.length)})</span>
        <span>{tr("เกินกำหนด")} <b style={{ color: overdue > 0 ? UI.danger : undefined }}>{money(overdue)}</b></span>
      </Space>
      <Form form={form} layout="vertical">
        <Space wrap align="start">
          <Form.Item name="method" label={tr("ช่องทาง")} rules={[{ required: true }]}>
            <Radio.Group optionType="button" options={Object.entries(AR_METHOD).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Form.Item name="amount" label={tr("ยอดรับ (บาท)")} rules={[{ required: true }]}>
            <InputNumber min={0.01} step={100} style={{ width: 160 }} onChange={(x) => !manual && setPlan(oldestFirst(r2(Number(x || 0) + wht), bills))} />
          </Form.Item>
          <Form.Item name="whtAmount" label={tr("หัก ณ ที่จ่าย (บาท)")} tooltip={tr("ร้านหักภาษีไว้ — ตัดหนี้เต็มบิล (รับ + หัก) ต้องแนบหนังสือรับรองก่อนยืนยัน")}>
            <InputNumber min={0} step={10} style={{ width: 140 }} onChange={(x) => !manual && setPlan(oldestFirst(r2(amount + Number(x || 0)), bills))} />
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
        {wht > 0 && (
          <Form.Item label={tr("หนังสือรับรองการหัก ณ ที่จ่าย (ต้องมีก่อนยืนยัน)")}>
            <ProofPicker value={whtFiles} onChange={setWhtFiles} />
          </Form.Item>
        )}
        <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={1} maxLength={500} /></Form.Item>
      </Form>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
        <Tally label={tr("ตัดบิล")} got={planSum} need={cut} allowUnder />
        <Space wrap size={8}>
          {advance > 0.005 && <Tag color="blue">{tr("เงินรับล่วงหน้า {0}", money(advance))}</Tag>}
          <Button size="small" onClick={() => tick(bills.filter((b) => b.dueDate <= today).map((b) => b.id))} disabled={!bills.length}>{tr("ติ๊กบิลที่ถึงกำหนด")}</Button>
          <Button size="small" onClick={() => tick(bills.map((b) => b.id))} disabled={!bills.length}>{tr("ติ๊กทั้งหมด")}</Button>
          <Button size="small" type="primary" ghost onClick={payFull} disabled={!planSum}>{tr("ชำระเต็มจำนวนที่ติ๊ก")}</Button>
          <Button size="small" icon={<ReloadOutlined />} onClick={() => { setManual(false); setPlan(oldestFirst(cut, bills)); }} disabled={!bills.length}>{tr("ตัดเก่าสุดก่อนใหม่")}</Button>
        </Space>
      </div>
      {manual && planSum > 0 && (
        <Alert type={same(planSum, cut) ? "success" : "warning"} showIcon style={{ margin: "4px 0" }}
          message={same(planSum, cut) ? tr("ยอดที่ติ๊ก {0} ตรงกับที่ลูกค้าจ่าย", money(planSum)) : planSum > cut ? tr("ยอดที่ติ๊ก {0} มากกว่าที่ลูกค้าจ่าย {1} อยู่ {2} — ลดยอดตัดหรือแก้ยอดรับ", money(planSum), money(cut), money(r2(planSum - cut))) : tr("ลูกค้าจ่าย {0} มากกว่ายอดที่ติ๊ก {1} อยู่ {2} — ส่วนเกินเป็นเงินรับล่วงหน้า", money(cut), money(planSum), money(r2(cut - planSum)))} />
      )}
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ติ๊กเลือกบิลที่ลูกค้าจ่ายเอง หรือให้ระบบตัดบิลเก่าสุดก่อน — แก้ยอดรายบิลในช่อง \"ตัด\" ได้")}</Typography.Text>
      <Table
        size="small" rowKey="id" pagination={false} scroll={{ x: "max-content", y: 300 }} dataSource={bills} style={{ marginTop: 6 }}
        rowSelection={{ selectedRowKeys: bills.filter((b) => (plan[b.id] || 0) > 0).map((b) => b.id), onChange: (keys) => tick(keys as string[]) }}
        locale={{ emptyText: tr("ร้านนี้ไม่มีบิลค้าง — ยอดที่รับทั้งหมดจะเป็นเงินรับล่วงหน้า") }}
        columns={[
          { title: tr("วันที่บิล"), dataIndex: "billDate", render: day },
          { title: tr("เลขที่"), dataIndex: "docNo", render: (v, r) => <>{v}{r.source && <div style={{ fontSize: 12, color: UI.textSecondary }}>{AR_SOURCE[r.source] || r.source}</div>}</> },
          { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: (v, r) => <>{money(v)}<div style={{ fontSize: 12, color: r.daysOver > 0 ? UI.danger : UI.textSecondary }}>{tr("ครบกำหนด {0}", day(r.dueDate))}{r.daysOver > 0 ? ` · ${tr("เกิน {0} วัน", r.daysOver)}` : ""}</div></> },
          { title: tr("ตัด"), align: "right", render: (_, r) => <InputNumber size="small" min={0} max={r.remaining} value={plan[r.id] || 0} onChange={(x) => { setManual(true); setPlan({ ...plan, [r.id]: r2(Number(x || 0)) }); }} style={{ width: 130 }} /> },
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
  const bounce = async () => {
    const res = await run<any>(api.finance.post(`/ar/receipts/${id}/bounce`, { reason }), tr("บันทึกเช็คคืนแล้ว"));
    if (!res) return;
    if (res.hold?.ok) message.info(tr("พักร้านแล้ว (งดรับออเดอร์) — ปลดได้ที่ข้อมูลหลัก → ลูกค้า → เครดิต"));
    else message.warning(tr("พักร้านไม่สำเร็จ: {0} — ตั้งพักเองที่ข้อมูลหลัก", res.hold?.error || ""), 8);
    setReason(""); r.reload(); onChange();
  };
  return (
    <Modal title={x ? `${x.no || x.draftNo} · ${x.customerName}` : tr("การรับเงิน")} open={!!id} onCancel={onClose} footer={null} width={820} zIndex={1100} destroyOnClose>
      <LoadState load={r} rows={6}>{(x: any) => (
        <>
          <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
            <Descriptions.Item label={tr("สถานะ")}><Tag color={RECEIPT_STATUS[x.status]?.color}>{RECEIPT_STATUS[x.status]?.label}</Tag></Descriptions.Item>
            <Descriptions.Item label={tr("ยอด")}><b>{money(x.amount)}</b> · {AR_METHOD[x.method]}{Number(x.whtAmount) > 0 ? ` · ${tr("หัก ณ ที่จ่าย {0}", money(x.whtAmount))}` : ""}{Number(x.advanceAmount) > 0 ? ` · ${tr("ล่วงหน้า {0}", money(x.advanceAmount))}` : ""}</Descriptions.Item>
            <Descriptions.Item label={tr("รับเมื่อ")}>{dateTime(x.receivedAt)}</Descriptions.Item>
            <Descriptions.Item label={tr("อ้างอิง")}>{x.ref || "-"}</Descriptions.Item>
            {x.method === "cheque" && <Descriptions.Item label={tr("เช็ค")} span={2}>{x.chequeBank} · {x.chequeNo} · {day(x.chequeDate)}</Descriptions.Item>}
            <Descriptions.Item label={tr("บันทึกโดย")}>{x.recordedBy} · {dateTime(x.recordedAt)}</Descriptions.Item>
            <Descriptions.Item label={tr("ยืนยัน/ตัดสินโดย")}>{x.confirmedBy ? `${confirmerLabel(x.confirmedBy)} · ${dateTime(x.confirmedAt)}` : x.status === "rejected" ? dateTime(x.confirmedAt) : "-"}</Descriptions.Item>
            {x.rejectReason && <Descriptions.Item label={tr("เหตุที่ไม่ผ่าน")} span={2}>{x.rejectReason}</Descriptions.Item>}
            {x.voidReason && <Descriptions.Item label={tr("เหตุที่ยกเลิก")} span={2}>{x.voidReason}{x.voidedBy ? ` (${x.voidedBy} · ${dateTime(x.voidedAt)})` : ""}</Descriptions.Item>}
            {x.bounceReason && <Descriptions.Item label={tr("เช็คคืน")} span={2}>{x.bounceReason} ({x.bouncedBy} · {dateTime(x.bouncedAt)})</Descriptions.Item>}
            {x.note && <Descriptions.Item label={tr("หมายเหตุ")} span={2}>{x.note}</Descriptions.Item>}
          </Descriptions>
          <Table
            size="small" rowKey="invoiceId" pagination={false} style={{ marginTop: 12 }} dataSource={x.planDetail} scroll={{ x: "max-content" }}
            locale={{ emptyText: tr("ไม่ได้ตัดบิล — ทั้งยอดเป็นเงินรับล่วงหน้า") }}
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
          <Attachments entityType="ar_receipt" entityId={x.id} kinds={x.method === "cheque" ? ["cheque", "slip", "wht_cert", "other"] : ["slip", "cheque", "wht_cert", "other"]} canUpload={can("ar.receipt.create") && ["recorded", "confirmed"].includes(x.status)} onChange={() => { r.reload(); onChange(); }} />
          <Space wrap style={{ marginTop: 16 }}>
            {x.status === "recorded" && can("ar.receipt.confirm") && !mine && (
              <Popconfirm title={tr("ยืนยันว่าเงินเข้าแล้ว — ตัดหนี้และออกใบเสร็จ?")} onConfirm={() => act("confirm", {}, tr("ยืนยันแล้ว"))}>
                <Button type="primary" icon={<CheckOutlined />}>{tr("ยืนยันเงินเข้า")}</Button>
              </Popconfirm>
            )}
            {x.status === "recorded" && mine && can("ar.receipt.confirm") && <Typography.Text type="secondary">{tr("รายการที่คุณบันทึกเอง ต้องให้อีกคนยืนยัน")}</Typography.Text>}
            {x.status === "recorded" && (mine || can("ar.receipt.confirm")) && (
              <Popconfirm title={tr("ยกเลิกรายการรับเงินนี้? (ยังไม่ได้ตัดหนี้)")} onConfirm={() => act("cancel", { reason }, tr("ยกเลิกแล้ว"))}>
                <Button icon={<StopOutlined />}>{tr("ยกเลิกรายการ")}</Button>
              </Popconfirm>
            )}
            {x.no && <Button icon={<PrinterOutlined />} href={`/print/ar-receipt/${x.id}`} target="_blank">{tr("พิมพ์ใบเสร็จ")}</Button>}
          </Space>
          {((x.status === "recorded" && can("ar.receipt.confirm") && !mine) || (x.status === "confirmed" && can("ar.receipt.void"))) && (
            <ReasonBox value={reason} onChange={setReason} hint={x.status === "recorded" ? tr("ใส่เหตุผลก่อนกด \"ไม่ผ่าน\"") : (x.method === "cheque" ? tr("ใส่เหตุผลก่อนยกเลิกใบเสร็จหรือบันทึกเช็คคืน") : tr("ใส่เหตุผลก่อนยกเลิกใบเสร็จ"))}>
              {x.status === "recorded" && (
                <Button danger icon={<CloseOutlined />} disabled={!reason.trim()} onClick={() => act("reject", { reason }, tr("บันทึกว่าไม่ผ่านแล้ว"))}>{tr("ไม่ผ่าน")}</Button>
              )}
              {x.status === "confirmed" && (
                <Popconfirm title={tr("ยกเลิกใบเสร็จนี้? หนี้จะกลับเป็นค้าง")} onConfirm={() => act("void", { reason }, tr("ยกเลิกใบเสร็จแล้ว"))} disabled={!reason.trim()}>
                  <Button danger disabled={!reason.trim()}>{tr("ยกเลิกใบเสร็จ")}</Button>
                </Popconfirm>
              )}
              {x.status === "confirmed" && x.method === "cheque" && (
                <Popconfirm title={tr("บันทึกเช็คคืน? บิลเดิมคงจ่ายแล้ว ระบบตั้งหนี้เช็คคืนแยก และพักร้าน (งดรับออเดอร์)")} onConfirm={() => bounce()} disabled={!reason.trim()}>
                  <Button danger disabled={!reason.trim()}>{tr("เช็คคืน")}</Button>
                </Popconfirm>
              )}
            </ReasonBox>
          )}
        </>
      )}</LoadState>
    </Modal>
  );
}

// ---------- ช่วงที่ 2: เอกสารตัดหนี้ (AJ) ----------
type Credit = Inv;
const sumLeft = (xs: Inv[]) => r2(xs.reduce((s, x) => s + x.remaining, 0));
function lines(plan: Record<string, number>) {
  return Object.entries(plan).filter(([, a]) => Number(a) > 0).map(([invoiceId, a]) => ({ invoiceId, amount: Number(a) }));
}
function PickTable({ rows, plan, setPlan, credit }: { rows: Inv[]; plan: Record<string, number>; setPlan: (p: Record<string, number>) => void; credit?: boolean }) {
  return (
    <Table
      size="small" rowKey="id" pagination={false} scroll={{ x: "max-content", y: 220 }} dataSource={rows}
      locale={{ emptyText: credit ? tr("ร้านนี้ไม่มีเครดิตคงเหลือ") : tr("ร้านนี้ไม่มีบิลค้าง") }}
      columns={[
        { title: credit ? tr("เครดิต") : tr("บิล"), dataIndex: "docNo", render: (v, r) => <>{v}{r.source && AR_SOURCE[r.source] ? <Typography.Text type="secondary"> · {AR_SOURCE[r.source]}</Typography.Text> : null}</> },
        { title: tr("วันที่"), dataIndex: "billDate", render: day },
        ...(credit ? [] : [{ title: tr("ครบกำหนด"), dataIndex: "dueDate", render: day }]),
        { title: tr("คงเหลือ"), dataIndex: "remaining", align: "right" as const, render: money },
        { title: tr("ใช้"), align: "right" as const, render: (_: any, r: Inv) => <InputNumber size="small" min={0} max={r.remaining} value={plan[r.id] || 0} onChange={(x) => setPlan({ ...plan, [r.id]: r2(Number(x || 0)) })} style={{ width: 120 }} /> },
      ]}
    />
  );
}

// หักเครดิตของร้าน (เงินล่วงหน้า / CN / ใบลดหนี้ยกมา) กับบิลค้าง — ระบบเสนอเก่าสุดก่อน แก้ได้
export function CreditApplyModal({ open, customerCode, invoices, onClose, onDone }: { open: boolean; customerCode?: string; invoices: Inv[]; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const bills = useMemo(() => invoices.filter((i) => i.kind === "bill" && i.remaining > 0), [invoices]);
  const credits = useMemo(() => invoices.filter((i) => i.kind === "credit" && i.remaining > 0), [invoices]);
  const [amount, setAmount] = useState(0);
  const [bp, setBp] = useState<Record<string, number>>({});
  const [cp, setCp] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const fill = (a: number) => { setAmount(a); setBp(oldestFirst(a, bills)); setCp(oldestFirst(a, credits.map((c) => ({ ...c, dueDate: c.billDate })))); };
  useEffect(() => { if (open) { fill(Math.min(sumLeft(bills), sumLeft(credits))); setNote(""); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const bs = r2(Object.values(bp).reduce((s, v) => s + v, 0)), cs = r2(Object.values(cp).reduce((s, v) => s + v, 0));
  const ok = amount > 0 && same(bs, amount) && same(cs, amount);
  const submit = async () => {
    setBusy(true);
    const r = await run<any>(api.finance.post("/ar/credit-apply", { customerCode, amount, bills: lines(bp), credits: lines(cp), note }), tr("หักเครดิตแล้ว"));
    setBusy(false);
    if (r) onDone();
  };
  return (
    <Modal title={tr("หักเครดิตของร้านกับบิล")} open={open} onCancel={onClose} onOk={submit} okText={tr("หักเครดิต")} okButtonProps={{ disabled: !ok }} confirmLoading={busy} width={860} zIndex={1100} destroyOnClose>
      {(!credits.length || !bills.length) && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={!credits.length ? tr("ร้านนี้ไม่มีเครดิตคงเหลือให้หัก") : tr("ร้านนี้ไม่มีบิลค้างให้ตัด")} />}
      <Space wrap style={{ marginBottom: 4 }}>
        <Typography.Text>{tr("ยอดที่หัก (บาท)")}</Typography.Text>
        <InputNumber min={0.01} max={Math.min(sumLeft(bills), sumLeft(credits))} value={amount} onChange={(x) => fill(r2(Number(x || 0)))} style={{ width: 160 }} />
        <Typography.Text type="secondary">{tr("เครดิตคงเหลือ {0} · บิลค้าง {1}", money(sumLeft(credits)), money(sumLeft(bills)))}</Typography.Text>
      </Space>
      <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }}>{tr("ยอดใช้เครดิตและยอดตัดบิลต้องเท่ากับยอดที่หักทั้งคู่ จึงจะกดหักเครดิตได้")}</Typography.Text>
      <Tally label={tr("ใช้เครดิต")} got={cs} need={amount} />
      <PickTable rows={credits} plan={cp} setPlan={setCp} credit />
      <Tally label={tr("ตัดบิล")} got={bs} need={amount} />
      <PickTable rows={bills} plan={bp} setPlan={setBp} />
      <Input.TextArea rows={1} maxLength={500} placeholder={tr("หมายเหตุ")} value={note} onChange={(e) => setNote(e.target.value)} style={{ marginTop: 12 }} />
    </Modal>
  );
}

// ขอคืนเงินจากเครดิตของร้าน → รอผู้อนุมัติ (พี่แจ็ค — คนละคนกับผู้ขอ) แนบหลักฐานการคืนเงินก่อนอนุมัติ
export function RefundModal({ open, customerCode, invoices, onClose, onDone }: { open: boolean; customerCode?: string; invoices: Inv[]; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const credits = useMemo(() => invoices.filter((i) => i.kind === "credit" && i.remaining > 0), [invoices]);
  const [cp, setCp] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const amount = Number(Form.useWatch("amount", form) || 0);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ method: "transfer", amount: sumLeft(credits) }); setCp(oldestFirst(sumLeft(credits), credits.map((c) => ({ ...c, dueDate: c.billDate })))); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const cs = r2(Object.values(cp).reduce((s, v) => s + v, 0));
  const submit = async () => {
    const v = await form.validateFields();
    if (Math.abs(cs - Number(v.amount)) > 0.005) return message.error(tr("ยอดเครดิตที่เลือก {0} ไม่เท่ากับยอดคืน {1}", money(cs), money(v.amount)));
    setBusy(true);
    const r = await run<any>(api.finance.post("/ar/refunds", { customerCode, amount: Number(v.amount), method: v.method, reason: v.reason, refundRef: v.refundRef, credits: lines(cp) }), tr("ส่งคำขอคืนเงินแล้ว — รอผู้อนุมัติ"));
    setBusy(false);
    if (r) onDone();
  };
  return (
    <Modal title={tr("ขอคืนเงินให้ลูกค้า")} open={open} onCancel={onClose} onOk={submit} okText={tr("ส่งคำขอคืนเงิน")} okButtonProps={{ disabled: !credits.length }} confirmLoading={busy} width={760} zIndex={1100} destroyOnClose>
      {credits.length
        ? <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("คำขอนี้ต้องให้ผู้อนุมัติ (พี่แจ็ค) อนุมัติก่อนเครดิตจะถูกตัด")} description={tr("แนบสลิปโอนคืน / ใบรับเงินของร้าน ในหน้าเอกสารตัดหนี้ก่อนอนุมัติ")} />
        : <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ร้านนี้ไม่มีเครดิตคงเหลือให้คืน")} />}
      <Form form={form} layout="vertical">
        <Space wrap align="start">
          <Form.Item name="amount" label={tr("ยอดคืน (บาท)")} rules={[{ required: true }]}><InputNumber min={0.01} max={sumLeft(credits)} style={{ width: 160 }} onChange={(x) => setCp(oldestFirst(r2(Number(x || 0)), credits.map((c) => ({ ...c, dueDate: c.billDate }))))} /></Form.Item>
          <Form.Item name="method" label={tr("วิธีคืน")} rules={[{ required: true }]}><Radio.Group optionType="button" options={Object.entries(REFUND_METHOD).map(([value, label]) => ({ value, label }))} /></Form.Item>
          <Form.Item name="refundRef" label={tr("บัญชี / อ้างอิง")}><Input maxLength={100} style={{ width: 200 }} /></Form.Item>
        </Space>
        <Form.Item name="reason" label={tr("เหตุผล")} rules={[{ required: true, whitespace: true }]}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
      </Form>
      <Tally label={tr("ใช้เครดิต")} got={cs} need={amount} />
      <PickTable rows={credits} plan={cp} setPlan={setCp} credit />
    </Modal>
  );
}

// ปัดเศษ (≤ เพดาน ค่าเริ่ม 50 บาท) / หนี้สูญ — สิทธิ์ ar.writeoff + เหตุผลบังคับ
export function WriteoffModal({ open, customerCode, invoices, onClose, onDone }: { open: boolean; customerCode?: string; invoices: Inv[]; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const bills = useMemo(() => invoices.filter((i) => i.kind === "bill" && i.remaining > 0), [invoices]);
  const settings = useLoad<any>(() => (api.ready && open ? api.finance.get("/ar/settings") : null), [api, open]);
  const [bp, setBp] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const kind = Form.useWatch("kind", form);
  const amount = Number(Form.useWatch("amount", form) || 0);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ kind: "rounding" }); setBp({}); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const bs = r2(Object.values(bp).reduce((s, v) => s + v, 0));
  const max = kind === "rounding" ? settings.data?.roundingMax ?? 50 : sumLeft(bills);
  const submit = async () => {
    const v = await form.validateFields();
    if (Math.abs(bs - Number(v.amount)) > 0.005) return message.error(tr("ยอดที่ตัดรายบิล {0} ไม่เท่ากับ {1}", money(bs), money(v.amount)));
    setBusy(true);
    const r = await run<any>(api.finance.post("/ar/writeoffs", { customerCode, kind: v.kind, amount: Number(v.amount), reason: v.reason, bills: lines(bp) }), v.kind === "rounding" ? tr("ปัดเศษแล้ว") : tr("ตัดหนี้สูญแล้ว"));
    setBusy(false);
    if (r) onDone();
  };
  return (
    <Modal title={tr("ปัดเศษ / หนี้สูญ")} open={open} onCancel={onClose} onOk={submit} okText={kind === "writeoff" ? tr("ตัดหนี้สูญ") : tr("ปัดเศษ")} okButtonProps={{ danger: kind === "writeoff", disabled: !bills.length }} confirmLoading={busy} width={760} zIndex={1100} destroyOnClose>
      <Form form={form} layout="vertical">
        <Space wrap align="start">
          <Form.Item name="kind" label={tr("ชนิด")}><Radio.Group optionType="button" options={[{ value: "rounding", label: tr("ปัดเศษส่วนขาด") }, { value: "writeoff", label: tr("หนี้สูญ") }]} /></Form.Item>
          <Form.Item name="amount" label={kind === "rounding" ? tr("ยอด (ไม่เกิน {0})", money(max)) : tr("ยอด")} rules={[{ required: true }]}><InputNumber min={0.01} max={max} style={{ width: 160 }} onChange={(x) => setBp(oldestFirst(r2(Number(x || 0)), bills))} /></Form.Item>
        </Space>
        {kind === "writeoff" && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("หนี้สูญ = ตัดยอดค้างทิ้งโดยไม่ได้รับเงิน — ใช้เมื่อเก็บไม่ได้แล้วจริง")} />}
        <Form.Item name="reason" label={tr("เหตุผล")} rules={[{ required: true, whitespace: true }]}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
      </Form>
      <Tally label={tr("ตัดบิล")} got={bs} need={amount} />
      {!Object.keys(bp).length && bills.length > 0 && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ใส่ยอดด้านบนแล้วระบบจะเสนอตัดบิลเก่าสุดก่อน")}</Typography.Text>}
      <PickTable rows={bills} plan={bp} setPlan={setBp} />
    </Modal>
  );
}

// ดูเอกสารตัดหนี้ + อนุมัติ / ไม่อนุมัติคืนเงิน · ยกเลิกการหัก/ปัดเศษ/หนี้สูญ · แนบหลักฐานคืนเงิน
export function SettlementModal({ id, onClose, onChange }: { id?: string; onClose: () => void; onChange: () => void }) {
  const api = usePif();
  const { can, username } = usePerms("finance");
  const r = useLoad<any>(() => (api.ready && id ? api.finance.get(`/ar/settlements/${id}`) : null), [api, id]);
  const [reason, setReason] = useState("");
  const x = r.data;
  const act = async (path: string, body: any, ok: string) => {
    if (await run(api.finance.post(`/ar/settlements/${id}/${path}`, body), ok)) { setReason(""); r.reload(); onChange(); }
  };
  const mine = x?.requestedBy === username;
  const voidPerm = x && (x.kind === "credit_apply" ? can("ar.credit.apply") : can("ar.writeoff"));
  const cols = [
    { title: tr("เลขที่"), dataIndex: "docNo" },
    { title: tr("ยอด"), dataIndex: "amount", align: "right" as const, render: money },
  ];
  return (
    <Modal title={x ? `${x.no} · ${SETTLE_KIND[x.kind] || x.kind} · ${x.customerName}` : tr("เอกสารตัดหนี้")} open={!!id} onCancel={onClose} footer={null} width={760} zIndex={1100} destroyOnClose>
      <LoadState load={r} rows={5}>{(x: any) => (
        <>
          <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
            <Descriptions.Item label={tr("สถานะ")}><Tag color={SETTLE_STATUS[x.status]?.color}>{SETTLE_STATUS[x.status]?.label}</Tag></Descriptions.Item>
            <Descriptions.Item label={tr("ยอด")}><b>{money(x.amount)}</b>{x.refundMethod ? ` · ${REFUND_METHOD[x.refundMethod]}` : ""}{x.refundRef ? ` · ${x.refundRef}` : ""}</Descriptions.Item>
            <Descriptions.Item label={tr("ทำ/ขอโดย")}>{x.requestedBy} · {dateTime(x.requestedAt)}</Descriptions.Item>
            <Descriptions.Item label={tr("อนุมัติ/ตัดสิน")}>{x.decidedBy ? `${x.decidedBy} · ${dateTime(x.decidedAt)}` : "-"}</Descriptions.Item>
            {x.reason && <Descriptions.Item label={tr("เหตุผล")} span={2}>{x.reason}</Descriptions.Item>}
            {x.rejectReason && <Descriptions.Item label={tr("เหตุที่ไม่อนุมัติ")} span={2}>{x.rejectReason}</Descriptions.Item>}
            {x.voidReason && <Descriptions.Item label={tr("เหตุที่ยกเลิก")} span={2}>{x.voidReason} ({x.voidedBy} · {dateTime(x.voidedAt)})</Descriptions.Item>}
          </Descriptions>
          {x.creditsDetail?.length > 0 && <><Typography.Title level={5} style={{ marginTop: 12 }}>{tr("เครดิตที่ใช้")}</Typography.Title><Table size="small" rowKey="invoiceId" pagination={false} dataSource={x.creditsDetail} columns={cols} scroll={{ x: "max-content" }} /></>}
          {x.billsDetail?.length > 0 && <><Typography.Title level={5} style={{ marginTop: 12 }}>{tr("บิลที่ตัด")}</Typography.Title><Table size="small" rowKey="invoiceId" pagination={false} dataSource={x.billsDetail} columns={cols} scroll={{ x: "max-content" }} /></>}
          {x.kind === "refund" && (
            <>
              <Typography.Title level={5} style={{ marginTop: 12 }}>{tr("หลักฐานการคืนเงิน")}</Typography.Title>
              <Attachments entityType="ar_settlement" entityId={x.id} kinds={["refund_slip", "other"]} canUpload={x.status === "requested" && (can("ar.refund.request") || can("ar.refund.approve"))} onChange={() => r.reload()} />
            </>
          )}
          <Space wrap style={{ marginTop: 16 }}>
            {x.kind === "refund" && x.status === "requested" && can("ar.refund.approve") && !mine && (
              <Popconfirm title={tr("อนุมัติคืนเงิน {0} บาท? เครดิตของร้านจะถูกตัด", money(x.amount))} onConfirm={() => act("approve", {}, tr("อนุมัติคืนเงินแล้ว"))}>
                <Button type="primary" icon={<CheckOutlined />}>{tr("อนุมัติคืนเงิน")}</Button>
              </Popconfirm>
            )}
            {x.kind === "refund" && x.status === "requested" && mine && <Typography.Text type="secondary">{tr("คำขอของคุณเอง ต้องให้ผู้อนุมัติอีกคนอนุมัติ")}</Typography.Text>}
          </Space>
          {((x.kind === "refund" && x.status === "requested" && (mine || can("ar.refund.approve"))) || (x.status === "done" && ["credit_apply", "writeoff", "rounding"].includes(x.kind) && voidPerm)) && (
            <ReasonBox value={reason} onChange={setReason} hint={x.status === "requested" ? (mine ? tr("ใส่เหตุผลก่อนยกเลิกคำขอ") : tr("ใส่เหตุผลก่อนกด \"ไม่อนุมัติ\"")) : tr("ใส่เหตุผลก่อนยกเลิกเอกสาร")}>
              {x.kind === "refund" && x.status === "requested" && (
                <Button danger icon={<CloseOutlined />} disabled={!reason.trim()} onClick={() => act("reject", { reason }, mine ? tr("ยกเลิกคำขอแล้ว") : tr("ไม่อนุมัติแล้ว"))}>{mine ? tr("ยกเลิกคำขอ") : tr("ไม่อนุมัติ")}</Button>
              )}
              {x.status === "done" && (
                <Popconfirm title={tr("ยกเลิกเอกสารนี้? หนี้และเครดิตจะกลับเหมือนเดิม")} onConfirm={() => act("void", { reason }, tr("ยกเลิกแล้ว"))} disabled={!reason.trim()}>
                  <Button danger icon={<StopOutlined />} disabled={!reason.trim()}>{tr("ยกเลิกเอกสาร")}</Button>
                </Popconfirm>
              )}
            </ReasonBox>
          )}
        </>
      )}</LoadState>
    </Modal>
  );
}
