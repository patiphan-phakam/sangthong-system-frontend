"use client";
// ใบกำกับภาษีเต็มรูป (service sales): ฟอร์มข้อมูลผู้ซื้อ (ดึงจากลูกค้าใน master-data ได้) + เปิดหน้าพิมพ์ A4
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, DatePicker, Form, Input, Modal, Segmented, Space, Table, Tag, Typography, message } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { run } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { baht } from "@/app/lib/pif/pos";

export const openTaxInvoice = (id: string) => window.open(`/print/pos-tax-invoice/${id}`, "_blank", "width=900,height=1000");

const addrText = (a: any) => [a.line1, a.line2, a.subdistrict, a.district, a.province, a.postcode].filter(Boolean).join(" ");

// ออกใบกำกับภาษีเต็มรูปจากบิลที่ชำระแล้ว (1 บิล: sale, หลายบิลรวมใบเดียว: sales) — ลูกค้าคนเดียวกันทุกบิล = เติมชื่อนิติบุคคล/เลขภาษี/สาขา/ที่อยู่ (ใบกำกับ > สำนักงาน > ที่อยู่แรก) ให้
export function TaxInvoiceModal({ api, sale: one, sales: many, open, onClose, onIssued }: { api: any; sale?: any; sales?: any[]; open: boolean; onClose: () => void; onIssued?: (ti: any) => void }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const [split, setSplit] = useState(false); // หลายบิล: รวมเป็นใบเดียว / แยกทีละบิล (คนละเลข — SRC-0115)
  const bills: any[] = useMemo(() => (many?.length ? many : one ? [one] : []), [many, one]);
  // ลูกค้าเดียวกันทุกบิล → ใช้ข้อมูลลูกค้า, ไม่งั้นกรอกเอง
  const sale = useMemo(() => (!bills.length ? null : new Set(bills.map((b) => b.customerId || null)).size === 1 ? bills[0] : { ...bills[0], customerId: null, customerName: "" }), [bills]);
  // แยกทีละบิล: ผู้ซื้อแยกตามบิล (SRC-0120) — เติมจากลูกค้าของแต่ละบิล
  const buyerOf = async (customerId: string | null, fallbackName: string) => {
    if (!customerId) return { buyerName: fallbackName || "", buyerTaxId: "", buyerBranchNo: "", buyerAddress: "" };
    const r: any = await api.master.get(`/customers/${customerId}`).catch(() => null);
    const p = r?.data?.party || {};
    const addrs = p.addresses || [];
    const a = addrs.find((x: any) => x.kind === "billing") || addrs.find((x: any) => x.kind === "office") || addrs[0];
    return { buyerName: p.legalName || fallbackName || "", buyerTaxId: p.taxId || "", buyerBranchNo: p.branchNo || "", buyerAddress: a ? addrText(a) : "" };
  };
  useEffect(() => {
    if (!open || bills.length < 2) return;
    let stop = false;
    const cache = new Map<string, Promise<any>>();
    Promise.all(bills.map((b) => {
      const k = b.customerId || `-${b.id}`;
      if (!cache.has(k)) cache.set(k, buyerOf(b.customerId || null, b.customerName || ""));
      return cache.get(k)!;
    })).then((buyers) => { if (!stop) form.setFieldsValue({ buyers }); });
    return () => { stop = true; };
  }, [open, bills]); // eslint-disable-line react-hooks/exhaustive-deps
  const copyFirst = () => {
    const all = form.getFieldValue("buyers") || [];
    if (all[0]) form.setFieldsValue({ buyers: all.map(() => ({ ...all[0] })) });
  };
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
    const { buyers, ...one } = v;
    const body = { ...one, customerId: sale.customerId || undefined };
    if (bills.length > 1 && split) {
      // ออกทีละบิลตามลำดับ ผู้ซื้อตามบิล — ใบที่ออกแล้วคงอยู่แม้บิลถัดไปไม่สำเร็จ
      const done: any[] = [];
      for (let i = 0; i < bills.length; i++) {
        const b = bills[i];
        const x = await run<any>(api.sales.post(`/sales/${b.id}/tax-invoice`, { ...(buyers?.[i] || {}), customerId: b.customerId || undefined }));
        if (!x) break;
        done.push(x);
        onIssued?.(x);
      }
      setBusy(false);
      if (!done.length) return;
      if (done.length === bills.length) message.success(tr("ออกใบกำกับภาษีแล้ว {0} ใบ", done.length));
      else message.warning(tr("ออกได้ {0} จาก {1} ใบ — บิลที่เหลือยังไม่มีใบกำกับ", done.length, bills.length));
      window.open(`/print/pos-tax-invoice/${done.map((x) => x.id).join(",")}`, "_blank", "width=900,height=1000");
      onClose();
      return;
    }
    const r = await run<any>(bills.length > 1 ? api.sales.post("/tax-invoices", { ...body, saleIds: bills.map((b) => b.id) }) : api.sales.post(`/sales/${sale.id}/tax-invoice`, body), tr("ออกใบกำกับภาษีแล้ว"));
    setBusy(false);
    if (!r) return;
    onIssued?.(r);
    openTaxInvoice(r.id);
    onClose();
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={submit} confirmLoading={busy} okText={bills.length > 1 && split ? tr("ออกใบกำกับ {0} ใบ", bills.length) : tr("ออกใบกำกับภาษี")} title={bills.length > 1 ? (split ? tr("ใบกำกับภาษีเต็มรูป — แยก {0} ใบ", bills.length) : tr("ใบกำกับภาษีเต็มรูป — รวม {0} บิล", bills.length)) : tr("ใบกำกับภาษีเต็มรูป — บิล {0}", sale?.docNo || "")} destroyOnClose>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={bills.length > 1
        ? tr("รวม {0} บิล ยอด {1} บาท — รายการ/ยอด/VAT มาจากบิลเหล่านี้ · ออกแล้วแก้ไม่ได้ — ถ้าผิดให้ผู้มีสิทธิ์ยกเลิกแล้วออกใหม่ (เลขใหม่)", bills.length, baht(bills.reduce((a, b) => a + Number(b.total), 0)))
        : tr("ยอด รายการ และ VAT มาจากบิลนี้ · ออกแล้วแก้ไม่ได้ — ถ้าผิดให้ผู้มีสิทธิ์ยกเลิกแล้วออกใหม่ (เลขใหม่)")} />
      {bills.length > 1 && (
        <Segmented block style={{ marginBottom: 12 }} value={split ? "split" : "one"} onChange={(v) => setSplit(v === "split")}
          options={[{ value: "one", label: tr("รวมเป็นใบเดียว") }, { value: "split", label: tr("แยกทีละบิล ({0} ใบ คนละเลข)", bills.length) }]} />
      )}
      <Form form={form} layout="vertical">
        {bills.length > 1 && split ? (
          <>
            <Space style={{ marginBottom: 8 }}><Typography.Text type="secondary">{tr("ผู้ซื้อแยกตามบิล — เติมจากลูกค้าของแต่ละบิลให้แล้ว แก้ได้")}</Typography.Text><Button size="small" onClick={copyFirst}>{tr("ใช้ผู้ซื้อเดียวกับบิลแรกทุกใบ")}</Button></Space>
            <div style={{ maxHeight: "55vh", overflowY: "auto", paddingRight: 4 }}>
              {bills.map((b, i) => (
                <div key={b.id} style={{ border: "1px solid #eee", borderRadius: 8, padding: "8px 12px", marginBottom: 10 }}>
                  <div style={{ marginBottom: 6 }}><b>{tr("ใบที่ {0}", i + 1)}</b> · {tr("บิล")} {b.docNo} · {baht(Number(b.total))}{b.customerName ? ` · ${b.customerCode || ""} ${b.customerName}` : ""}</div>
                  <BuyerFields prefix={["buyers", i]} autoFocus={i === 0} />
                </div>
              ))}
            </div>
          </>
        ) : <BuyerFields autoFocus />}
      </Form>
    </Modal>
  );
}

// ช่องผู้ซื้อ (ชื่อ เลขภาษี สาขา ที่อยู่) — prefix = ชุดของบิลนั้นตอนแยกทีละบิล
function BuyerFields({ prefix, autoFocus }: { prefix?: (string | number)[]; autoFocus?: boolean }) {
  const n = (k: string) => (prefix ? [...prefix, k] : k);
  return (
    <>
      <Form.Item name={n("buyerName")} label={tr("ชื่อผู้ซื้อ (บุคคล/นิติบุคคล)")} rules={[{ required: true, whitespace: true, max: 250 }]}><Input autoFocus={autoFocus} /></Form.Item>
      <Space.Compact block>
        <Form.Item name={n("buyerTaxId")} label={tr("เลขประจำตัวผู้เสียภาษี")} style={{ flex: 2 }} rules={[{ pattern: /^[\d-\s]{0,17}$/, message: tr("ตัวเลข 13 หลัก") }]}><Input inputMode="numeric" placeholder={tr("ว่างได้ถ้าผู้ซื้อไม่ได้จดทะเบียน VAT")} /></Form.Item>
        <Form.Item name={n("buyerBranchNo")} label={tr("สาขา (00000 = สำนักงานใหญ่)")} style={{ flex: 1 }} rules={[{ pattern: /^\d{0,5}$/, message: tr("ตัวเลขไม่เกิน 5 หลัก") }]}><Input inputMode="numeric" /></Form.Item>
      </Space.Compact>
      <Form.Item name={n("buyerAddress")} label={tr("ที่อยู่ผู้ซื้อ")} rules={[{ required: true, whitespace: true, max: 500 }]}><Input.TextArea rows={prefix ? 2 : 3} /></Form.Item>
    </>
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
            {t.billCount > 1 && <Tag color="blue">{tr("รวม {0} บิล", t.billCount)}</Tag>}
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

// ใบกำกับเต็มรูปรวมหลายบิล: เลือกบิลที่ชำระแล้ว มี VAT และยังไม่มีใบเต็มรูป (สาขาเดียวกัน) → กรอกผู้ซื้อ → ออกใบเดียว
export function MultiTaxInvoiceModal({ api, open, onClose, onIssued }: { api: any; open: boolean; onClose: () => void; onIssued?: (ti: any) => void }) {
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf("month"), dayjs().endOf("day")]);
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<any[]>([]);
  const [buyer, setBuyer] = useState(false);
  useEffect(() => { if (open) { setPicked([]); setBuyer(false); } }, [open]);
  useEffect(() => {
    if (!open || !api.ready) return;
    setLoading(true);
    api.sales.get("/sales", { params: { status: "paid", noTaxInvoice: 1, from: range[0].toISOString(), to: range[1].toISOString(), q: q || undefined, take: 500 } })
      .then((r: any) => setRows(r.data?.rows || [])).catch(() => setRows([])).finally(() => setLoading(false));
  }, [open, api, range, q]);
  const branches = new Set(picked.map((x) => x.branchId));
  const total = picked.reduce((a, b) => a + Number(b.total), 0);
  return (
    <>
      <Modal open={open && !buyer} onCancel={onClose} width={820} title={tr("ใบกำกับภาษีเต็มรูป — รวมหลายบิล")}
        okText={tr("ถัดไป: ข้อมูลผู้ซื้อ ({0} บิล)", picked.length)} okButtonProps={{ disabled: !picked.length || branches.size > 1 }} onOk={() => setBuyer(true)}>
        <Space wrap style={{ marginBottom: 8 }}>
          <DatePicker.RangePicker value={range} onChange={(v) => v && v[0] && v[1] && setRange([v[0].startOf("day"), v[1].endOf("day")])} format="DD/MM/YYYY" />
          <Input.Search allowClear placeholder={tr("เลขที่ / ลูกค้า")} onSearch={(v) => setQ(v.trim())} style={{ width: 240 }} />
        </Space>
        <Typography.Paragraph type="secondary" style={{ margin: "0 0 8px" }}>{tr("แสดงเฉพาะบิลที่ชำระแล้ว มี VAT และยังไม่มีใบกำกับเต็มรูป · เลือก {0} บิล รวม {1} บาท", picked.length, baht(total))}</Typography.Paragraph>
        {branches.size > 1 && <Alert type="error" showIcon style={{ marginBottom: 8 }} message={tr("รวมได้เฉพาะบิลสาขาเดียวกัน")} />}
        <Table size="small" rowKey="id" loading={loading} dataSource={rows} pagination={{ pageSize: 10 }}
          rowSelection={{ selectedRowKeys: picked.map((x) => x.id), preserveSelectedRowKeys: true, onChange: (_, sel) => setPicked(sel) }}
          columns={[
            { title: tr("เลขที่"), dataIndex: "docNo" },
            { title: tr("เวลา"), dataIndex: "paidAt", render: dateTime },
            { title: tr("ลูกค้า"), dataIndex: "customerName", render: (v) => v || tr("ลูกค้าทั่วไป") },
            { title: tr("ยอด"), dataIndex: "total", align: "right", render: baht },
          ]} />
      </Modal>
      <TaxInvoiceModal api={api} sales={picked} open={open && buyer} onClose={() => setBuyer(false)} onIssued={(t) => { onIssued?.(t); onClose(); }} />
    </>
  );
}
