"use client";
// เจ้าหนี้ผู้ขาย + จ่ายเงิน (จ่าย 1 ครั้ง ตัดได้หลายใบของผู้ขายเดียวกัน)
import { tr } from "@/app/lib/pif/i18n";
import { DollarOutlined, EditOutlined, PaperClipOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, Input, Modal, Segmented, Space, Table, Tabs, Tag, Typography, } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, PAY_METHOD, PAYABLE_STATUS } from "@/app/lib/pif/labels";
import { Attachments, PayModal } from "@/app/lib/pif/finance-ui";
import { SignaturePad } from "@/app/lib/pif/signature-pad";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";

const r2 = (v: number) => Math.round(v * 100) / 100;

export default function PayablesPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const { byId } = useSuppliers();
  const [supplierId, setSupplierId] = useState<string>();
  const [status, setStatus] = useState<string>("outstanding");
  // ค้นเลข Invoice ทุกผู้ขาย (SRC-0101 B2) — ติ๊กได้ทีละผู้ขายเหมือนเดิม
  const [qText, setQText] = useState("");
  const [q, setQ] = useState("");
  const list = useLoad<any[]>(
    () => (api.ready ? api.finance.get("/payables", { params: { supplierId, status: status === "outstanding" ? undefined : status, q: q || undefined } }) : null),
    [api, supplierId, status, q]
  );
  const payments = useLoad<any[]>(() => (api.ready ? api.finance.get("/payments", { params: { supplierId } }) : null), [api, supplierId]);
  const [selected, setSelected] = useState<string[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [proofOf, setProofOf] = useState<any>(null);
  const [signFor, setSignFor] = useState<any>(null);
  const [proofKey, setProofKey] = useState(0);
  const saveSignature = async (file: File, signer: string) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("entityType", "payment");
    fd.append("entityId", signFor.id);
    fd.append("kind", "signature");
    fd.append("label", signer);
    const ok = await run(api.finance.post("/attachments", fd, { headers: { "Content-Type": "multipart/form-data" } }), tr("บันทึกลายเซ็นแล้ว"));
    if (ok) { payments.reload(); setProofKey((k) => k + 1); }
    return !!ok;
  };
  const printConfirm = (id: string) => window.open(`/print/payment-confirm/${id}`, "_blank");

  const rows = list.data || [];
  const chosen = useMemo(() => rows.filter((r) => selected.includes(r.id)), [rows, selected]);
  const sameSupplier = new Set(chosen.map((c) => c.supplierId)).size <= 1;
  const today = dayjs().startOf("day");
  const openPay = () => setPayOpen(true);

  const sumRemaining = r2(rows.reduce((s, r) => s + Number(r.remaining || 0), 0));
  const overdue = r2(rows.filter((r) => dayjs(r.dueDate).isBefore(today)).reduce((s, r) => s + Number(r.remaining || 0), 0));
  // อายุบิลนับจากวันที่บิล 1 เดือน = 30 วัน (R20-B1): 1 / 2 / 3 / เกิน 3 เดือน
  const ageDays = (r: any) => Math.max(0, today.diff(dayjs(r.invoiceDate).startOf("day"), "day"));
  const ageMonth = (r: any) => Math.min(3, Math.floor(Math.max(0, ageDays(r) - 1) / 30));
  const AGE_LABEL = [tr("1 เดือน"), tr("2 เดือน"), tr("3 เดือน"), tr("เกิน 3 เดือน")];
  const byMonth = [0, 1, 2, 3].map((m) => r2(rows.filter((r) => Number(r.remaining) > 0.005 && ageMonth(r) === m).reduce((s, r) => s + Number(r.remaining || 0), 0)));

  return (
    <div>
      <PageCard
        title={tr("เจ้าหนี้ / จ่ายเงิน")}
        extra={
          can("payment.create") && (
            <Button type="primary" icon={<DollarOutlined />} disabled={!chosen.length || !sameSupplier} onClick={openPay}>{tr("จ่ายเงิน")}{" "}{chosen.length ? tr("({0} ใบ)", chosen.length) : ""}
            </Button>
          )
        }
      >
        <Space wrap>
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={(v) => { setSupplierId(v); setSelected([]); }} style={{ width: 320 }} />
          <Input.Search allowClear placeholder={tr("ค้นเลข Invoice")} style={{ width: 220 }} value={qText} onChange={(e) => { setQText(e.target.value); if (!e.target.value) { setQ(""); setSelected([]); } }} onSearch={(v) => { setQ(v.trim()); setSelected([]); }} />
          <Segmented
            value={status}
            onChange={(v) => { setStatus(String(v)); setSelected([]); }}
            options={[
              { value: "outstanding", label: tr("ค้างจ่าย") },
              { value: "paid", label: tr("จ่ายแล้ว") },
            ]}
          />
          {status === "outstanding" && (
            <Typography.Text>{tr("ค้างรวม")}{" "}<b>{money(sumRemaining)}</b>{" "}{tr("· เกินกำหนด")}{" "}<b style={{ color: overdue ? "#cf1322" : undefined }}>{money(overdue)}</b>
            </Typography.Text>
          )}
          {status === "outstanding" && (
            <Typography.Text type="secondary">
              {tr("อายุบิล:")} {AGE_LABEL.map((l, i) => <span key={l} style={{ marginLeft: 8, color: i === 3 && byMonth[i] ? "#cf1322" : undefined }}>{l} <b>{money(byMonth[i])}</b></span>)}
            </Typography.Text>
          )}
        </Space>
        {!sameSupplier && <Alert style={{ marginTop: 8 }} type="warning" showIcon message={tr("เลือกได้เฉพาะใบของผู้ขายเดียวกันต่อการจ่าย 1 ครั้ง")} />}
      </PageCard>

      <PageCard title=" ">
        <Tabs
          items={[
            {
              key: "payables",
              label: tr("ใบแจ้งหนี้ ({0})", rows.length),
              children: (
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  loading={list.loading}
                  dataSource={rows}
                  pagination={{ pageSize: 30 }}
                  rowSelection={status === "outstanding" && can("payment.create") ? { selectedRowKeys: selected, onChange: (k) => setSelected(k as string[]) } : undefined}
                  columns={[
                    { title: tr("ผู้ขาย"), render: (_, r: any) => byId[r.supplierId] ? `${byId[r.supplierId].code} · ${byId[r.supplierId].name}` : "-" },
                    { title: "Invoice", dataIndex: "invoiceNo" },
                    { title: tr("PO / ใบรับ"), render: (_, r: any) => <Typography.Text type="secondary">{r.poNo} · {(r.grnNos || []).join(", ")}</Typography.Text> },
                    { title: tr("วันที่"), dataIndex: "invoiceDate", render: day },
                    {
                      title: tr("ครบกำหนด"),
                      dataIndex: "dueDate",
                      render: (v, r: any) => <span style={{ color: r.status !== "paid" && dayjs(v).isBefore(today) ? "#cf1322" : undefined }}>{day(v)}</span>,
                      sorter: (a: any, b: any) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf(),
                    },
                    {
                      title: tr("อายุบิล"),
                      key: "age",
                      render: (_, r: any) => (Number(r.remaining) > 0.005 ? <Tag color={["default", "gold", "orange", "red"][ageMonth(r)]}>{AGE_LABEL[ageMonth(r)]} · {ageDays(r)} {tr("วัน")}</Tag> : "-"),
                      sorter: (a: any, b: any) => ageDays(a) - ageDays(b),
                    },
                    { title: tr("ก่อน VAT"), dataIndex: "subtotal", align: "right", render: money },
                    { title: tr("ส่วนลดเงินสด"), dataIndex: "cashDisc", align: "right", render: money },
                    { title: "VAT", dataIndex: "vat", align: "right", render: money },
                    { title: tr("รวม"), dataIndex: "total", align: "right", render: money },
                    { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: (v) => <b>{money(v)}</b> },
                    { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={PAYABLE_STATUS[v]?.color}>{PAYABLE_STATUS[v]?.label || v}</Tag> },
                  ]}
                />
              ),
            },
            {
              key: "payments",
              label: tr("ประวัติการจ่าย ({0})", payments.data?.length ?? 0),
              children: (
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  loading={payments.loading}
                  dataSource={payments.data || []}
                  columns={[
                    { title: tr("เลขที่"), dataIndex: "no" },
                    { title: tr("ผู้ขาย"), render: (_, p: any) => byId[p.supplierId]?.name || "-" },
                    { title: tr("วิธี"), dataIndex: "method", render: (v) => PAY_METHOD[v] || v },
                    { title: tr("ยอด"), dataIndex: "amount", align: "right", render: money },
                    { title: tr("ตัดใบ"), render: (_, p: any) => p.allocations.map((a: any) => `${a.payable?.invoiceNo} (${money(a.amount)})`).join(", ") },
                    { title: tr("หมายเหตุ"), dataIndex: "note" },
                    { title: tr("จ่ายโดย"), dataIndex: "paidBy" },
                    { title: tr("เมื่อ"), dataIndex: "paidAt", render: dateTime },
                    { title: tr("หลักฐาน"), dataIndex: "attachments", render: (v: number, p: any) => <Button size="small" icon={<PaperClipOutlined />} type={v ? "default" : "dashed"} danger={!v} onClick={() => setProofOf(p)}>{v ? tr("{0} ไฟล์", v) : tr("ยังไม่แนบ")}</Button> },
                    {
                      title: tr("ผู้แทนเซ็นรับ"),
                      render: (_, p: any) => (
                        <Space size={4}>
                          {can("attachment.upload") && <Button size="small" icon={<EditOutlined />} onClick={() => setSignFor(p)}>{tr("เซ็นรับเงิน")}</Button>}
                          <Button size="small" icon={<PrinterOutlined />} onClick={() => printConfirm(p.id)}>{tr("ใบยืนยัน")}</Button>
                        </Space>
                      ),
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      </PageCard>

      <PayModal
        open={payOpen}
        supplierId={chosen[0]?.supplierId}
        supplierName={byId[chosen[0]?.supplierId]?.name}
        items={chosen.map((c) => ({ id: c.id, invoiceNo: c.invoiceNo, dueDate: c.dueDate, remaining: Number(c.remaining) }))}
        onClose={() => setPayOpen(false)}
        onDone={() => { setPayOpen(false); setSelected([]); list.reload(); payments.reload(); }}
      />
      <Modal title={tr("หลักฐานการจ่าย {0}", proofOf?.no || "")} open={!!proofOf} footer={null} width={720} onCancel={() => setProofOf(null)} destroyOnClose>
        {proofOf && <Attachments key={proofKey} entityType="payment" entityId={proofOf.id} canUpload={can("attachment.upload")} onChange={payments.reload} />}
        {proofOf && (
          <Space style={{ marginTop: 8 }}>
            {can("attachment.upload") && <Button icon={<EditOutlined />} onClick={() => setSignFor(proofOf)}>{tr("ให้ผู้แทนเซ็นรับเงิน")}</Button>}
            <Button icon={<PrinterOutlined />} onClick={() => printConfirm(proofOf.id)}>{tr("พิมพ์ใบยืนยันการชำระ")}</Button>
          </Space>
        )}
      </Modal>
      <SignaturePad open={!!signFor} title={tr("ผู้แทนเซ็นรับเงิน {0}", signFor?.no || "")} onClose={() => setSignFor(null)} onSave={saveSignature} />
    </div>
  );
}
