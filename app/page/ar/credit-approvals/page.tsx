"use client";
// อนุมัติขายเชื่อ (ลูกหนี้ช่วงที่ 3): คำขอจากหน้าร้าน/ผู้รับออเดอร์เมื่อร้านค้างเกินกำหนด/เกินวงเงิน/ถูกพัก → อนุมัติครั้งเดียว (ยอด) หรือถึงวันที่ / ไม่อนุมัติ
// ผู้อนุมัติเปิดให้ร้านล่วงหน้าเองได้ · ยกเลิกการอนุมัติที่ยังไม่ได้ใช้ · วันผ่อนผันก่อนนับค้างเกินกำหนด
// API: GET/POST /ar/credit-approvals, POST /ar/credit-approvals/:id/approve|reject|revoke, GET /ar/credit-check, GET/PUT /ar/settings (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { AutoComplete, Button, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Segmented, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { openRow, tableEmpty } from "@/app/lib/pif/table-ui";

const STATUS: Record<string, { label: string; color: string }> = {
  requested: { label: tr("รออนุมัติ"), color: "gold" }, approved: { label: tr("อนุมัติ (ยังใช้ได้)"), color: "green" }, used: { label: tr("ใช้แล้ว"), color: "default" },
  rejected: { label: tr("ไม่อนุมัติ"), color: "red" }, revoked: { label: tr("ยกเลิก"), color: "default" },
};
const PROBLEM: Record<string, string> = { on_hold: tr("ถูกพัก"), overdue: tr("ค้างเกินกำหนด"), over_limit: tr("เกินวงเงิน"), no_credit: tr("ไม่มีเครดิต") };
const terms = (r: any) => (r.kind === "until" ? tr("ถึง {0}", r.untilDate) : tr("ครั้งเดียว ≤ {0}", money(r.amount)));

export default function ArCreditApprovalsPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const canApprove = can("ar.credit.approve");
  const [status, setStatus] = useState("requested");
  const list = useLoad<any[]>(() => (api.ready ? api.finance.get("/ar/credit-approvals", { params: { status: status === "all" ? undefined : status } }) : null), [api, status]);
  const settings = useLoad<any>(() => (api.ready ? api.finance.get("/ar/settings") : null), [api]);
  const [grace, setGrace] = useState<number>(0);
  useEffect(() => { if (settings.data) setGrace(settings.data.creditGraceDays ?? 0); }, [settings.data]);
  const [open, setOpen] = useState<any>(null); // คำขอที่กำลังตัดสิน
  const [create, setCreate] = useState(false);
  const reload = () => list.reload();

  return (
    <div>
      <PageCard title={tr("อนุมัติขายเชื่อ")} extra={canApprove && <Button type="primary" onClick={() => setCreate(true)}>{tr("อนุมัติให้ร้านล่วงหน้า")}</Button>}>
        <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
          {tr("ร้านที่ค้างเกินกำหนด เกินวงเงิน หรือถูกพัก ขายเชื่อได้เมื่อมีการอนุมัติที่ยังใช้ได้ — ร้านที่ไม่มีเครดิตต้องเปิดเครดิตที่ข้อมูลลูกค้าก่อน")}
        </Typography.Paragraph>
        <Segmented style={{ marginBottom: 12 }} value={status} onChange={(v) => setStatus(String(v))}
          options={[{ value: "requested", label: tr("รออนุมัติ") }, { value: "approved", label: tr("อนุมัติ (ยังใช้ได้)") }, { value: "used,rejected,revoked", label: tr("ปิดแล้ว") }, { value: "all", label: tr("ทั้งหมด") }]} />
        <Table
          rowKey="id" loading={list.loading} dataSource={list.data || []} pagination={{ pageSize: 50 }} scroll={{ x: "max-content" }} locale={tableEmpty(list, tr("ไม่มีคำขอขายเชื่อ"))}
          rowClassName={(r: any) => (r.status === "requested" && canApprove ? "row-clickable" : "")} onRow={(r: any) => (r.status === "requested" && canApprove ? openRow(() => setOpen(r)) : {})}
          columns={[
            { title: tr("ร้าน"), render: (_, r: any) => <><b>{r.customerName}</b><br /><Typography.Text type="secondary">{r.customerCode}</Typography.Text></> },
            { title: tr("ขอเมื่อ"), render: (_, r: any) => (r.requestedAt ? <>{dateTime(r.requestedAt)}<br /><Typography.Text type="secondary">{r.requestedBy} · {r.source === "pos" ? tr("หน้าร้าน") : r.source}</Typography.Text></> : <Typography.Text type="secondary">{tr("ผู้อนุมัติเปิดเอง")}</Typography.Text>) },
            { title: tr("ปัญหา"), dataIndex: "problems", render: (v: any[]) => (v || []).filter((p) => p.approvable).map((p) => <Tag key={p.code} color="orange" title={p.text}>{tr(PROBLEM[p.code] || p.code)}</Tag>) },
            { title: tr("อนุมัติ"), render: (_, r: any) => (r.status === "requested" ? tr("ขอ {0}", money(r.amount)) : terms(r)) },
            { title: tr("เหตุผล / หมายเหตุ"), render: (_, r: any) => <Typography.Text type="secondary">{[r.reason, r.decisionNote].filter(Boolean).join(" · ")}</Typography.Text> },
            { title: tr("สถานะ"), dataIndex: "status", render: (v, r: any) => <><Tag color={STATUS[v]?.color}>{tr(STATUS[v]?.label || v)}</Tag>{r.usedRef && <div><Typography.Text type="secondary">{r.usedRef}</Typography.Text></div>}</> },
            { title: tr("ผู้ตัดสิน"), render: (_, r: any) => (r.decidedBy ? <>{r.decidedBy}<br /><Typography.Text type="secondary">{dateTime(r.decidedAt)}</Typography.Text></> : "") },
            {
              title: "", render: (_, r: any) => canApprove && r.status === "approved" && (
                <Button size="small" danger onClick={(e) => { e.stopPropagation(); revoke(r); }}>{tr("ยกเลิก")}</Button>
              ),
            },
          ]}
        />
      </PageCard>
      <PageCard title={tr("ตั้งค่าการตรวจเครดิต")}>
        <Space wrap>
          {tr("วันผ่อนผันก่อนนับว่าค้างเกินกำหนด")}
          <InputNumber min={0} max={90} value={grace} onChange={(v) => setGrace(Number(v ?? 0))} disabled={!can("ar.settings")} style={{ width: 100 }} /> {tr("วัน")}
          {can("ar.settings") && <Button onClick={async () => { if (await run(api.finance.put("/ar/settings", { creditGraceDays: grace }), tr("บันทึกแล้ว"))) settings.reload(); }}>{tr("บันทึก")}</Button>}
          <Typography.Text type="secondary">{tr("0 = เลยวันครบกำหนด 1 วันก็ต้องอนุมัติ")}</Typography.Text>
        </Space>
      </PageCard>
      {open && <DecideModal api={api} row={open} onClose={() => setOpen(null)} onDone={() => { setOpen(null); reload(); }} />}
      {create && <CreateModal api={api} onClose={() => setCreate(false)} onDone={() => { setCreate(false); reload(); }} />}
    </div>
  );

  function revoke(r: any) {
    let reason = "";
    Modal.confirm({
      title: tr("ยกเลิกการอนุมัติของ {0}?", r.customerName), content: <Input.TextArea autoFocus placeholder={tr("เหตุผล (ต้องกรอก)")} onChange={(e) => (reason = e.target.value)} />,
      okText: tr("ยกเลิกการอนุมัติ"), okButtonProps: { danger: true },
      onOk: async () => { if (await run(api.finance.post(`/ar/credit-approvals/${r.id}/revoke`, { reason }), tr("ยกเลิกแล้ว"))) reload(); else throw new Error("x"); },
    });
  }
}

function CreditNow({ api, customerId, amount }: { api: any; customerId: string; amount?: number | null }) {
  const st = useLoad<any>(() => (api.ready && customerId ? api.finance.get("/ar/credit-check", { params: { customerId, amount: amount || 0 } }) : null), [api, customerId, amount]);
  const d = st.data;
  if (!d) return null;
  return (
    <Descriptions size="small" column={2} bordered style={{ marginBottom: 12 }}>
      <Descriptions.Item label={tr("ยอดค้างตอนนี้")}>{money(d.balance)}</Descriptions.Item>
      <Descriptions.Item label={tr("วงเงิน / เครดิต")}>{d.credit?.creditLimit == null ? tr("ไม่จำกัด") : money(d.credit.creditLimit)} · {d.credit?.creditDays ? tr("{0} วัน", d.credit.creditDays) : "-"}</Descriptions.Item>
      <Descriptions.Item label={tr("ค้างเกินกำหนด")}>{d.overdue.bills ? tr("{0} บิล {1} (เกินสูงสุด {2} วัน)", d.overdue.bills, money(d.overdue.amount), d.overdue.maxDaysOver) : "-"}</Descriptions.Item>
      <Descriptions.Item label={tr("ปัญหาตอนนี้")}>{d.problems.length ? d.problems.map((p: any) => <div key={p.code}>{p.text}</div>) : tr("ไม่มี")}</Descriptions.Item>
    </Descriptions>
  );
}

function DecideModal({ api, row, onClose, onDone }: { api: any; row: any; onClose: () => void; onDone: () => void }) {
  const [kind, setKind] = useState<"once" | "until">("once");
  const [amount, setAmount] = useState<number>(Number(row.amount));
  const [until, setUntil] = useState<dayjs.Dayjs | null>(dayjs().add(7, "day"));
  const [note, setNote] = useState("");
  const approve = async () => {
    const body = kind === "once" ? { kind, amount, note } : { kind, untilDate: until?.format("YYYY-MM-DD"), note };
    if (await run(api.finance.post(`/ar/credit-approvals/${row.id}/approve`, body), tr("อนุมัติแล้ว"))) onDone();
  };
  const reject = async () => { if (await run(api.finance.post(`/ar/credit-approvals/${row.id}/reject`, { note }), tr("บันทึกไม่อนุมัติแล้ว"))) onDone(); };
  return (
    <Modal open title={tr("คำขอขายเชื่อ — {0}", row.customerName)} onCancel={onClose} width={640}
      footer={[<Button key="r" danger disabled={!note.trim()} onClick={reject}>{tr("ไม่อนุมัติ")}</Button>, <Button key="a" type="primary" onClick={approve} disabled={kind === "once" ? !(amount > 0) : !until}>{tr("อนุมัติ")}</Button>]}>
      <Typography.Paragraph>{tr("{0} ขอขายเชื่อ {1} บาท", row.requestedBy, money(row.amount))}{row.reason ? ` — ${row.reason}` : ""}</Typography.Paragraph>
      <CreditNow api={api} customerId={row.customerId} amount={row.amount} />
      <Form layout="vertical">
        <Form.Item label={tr("แบบที่อนุมัติ")}>
          <Segmented value={kind} onChange={(v) => setKind(v as any)} options={[{ value: "once", label: tr("ครั้งเดียว (บิลเดียว)") }, { value: "until", label: tr("ขายเชื่อได้ถึงวันที่") }]} />
        </Form.Item>
        {kind === "once" ? (
          <Form.Item label={tr("ยอดสูงสุดของบิล")}><InputNumber min={0.01} value={amount} onChange={(v) => setAmount(Number(v || 0))} style={{ width: 200 }} /></Form.Item>
        ) : (
          <Form.Item label={tr("ถึงวันที่ (ไม่เกิน 3 เดือน)")}><DatePicker value={until} onChange={setUntil} disabledDate={(d) => d.isBefore(dayjs(), "day") || d.isAfter(dayjs().add(92, "day"))} /></Form.Item>
        )}
        <Form.Item label={tr("หมายเหตุ (ไม่อนุมัติต้องกรอก)")}><Input.TextArea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Form.Item>
      </Form>
    </Modal>
  );
}

function CreateModal({ api, onClose, onDone }: { api: any; onClose: () => void; onDone: () => void }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<any[]>([]);
  const [cust, setCust] = useState<any>(null);
  const [kind, setKind] = useState<"once" | "until">("until");
  const [amount, setAmount] = useState<number>();
  const [until, setUntil] = useState<dayjs.Dayjs | null>(dayjs().add(7, "day"));
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (q.trim().length < 2) return setOpts([]);
    const t = setTimeout(() => api.master.get("/customers", { params: { q, take: 20 } }).then((r: any) => setOpts(r.data.rows || r.data || [])).catch(() => setOpts([])), 300);
    return () => clearTimeout(t);
  }, [api, q]);
  const save = async () => {
    const body = { customerId: cust.id, reason, ...(kind === "once" ? { kind, amount } : { kind, untilDate: until?.format("YYYY-MM-DD") }) };
    if (await run(api.finance.post("/ar/credit-approvals", body), tr("อนุมัติแล้ว"))) onDone();
  };
  return (
    <Modal open title={tr("อนุมัติขายเชื่อให้ร้านล่วงหน้า")} onCancel={onClose} onOk={save} okText={tr("อนุมัติ")} width={640}
      okButtonProps={{ disabled: !cust || !reason.trim() || (kind === "once" ? !(Number(amount) > 0) : !until) }}>
      <Form layout="vertical">
        <Form.Item label={tr("ร้าน")}>
          <AutoComplete value={q} onChange={(v) => { setQ(v); setCust(null); }} placeholder={tr("ค้นชื่อ / รหัสร้าน")}
            options={opts.map((c: any) => ({ value: c.id, label: `${c.code} · ${c.displayName}` }))}
            onSelect={(id: string) => { const c = opts.find((x: any) => x.id === id); setCust(c); setQ(`${c.code} · ${c.displayName}`); }} />
        </Form.Item>
        {cust && <CreditNow api={api} customerId={cust.id} amount={kind === "once" ? amount : 0} />}
        <Form.Item label={tr("แบบที่อนุมัติ")}>
          <Segmented value={kind} onChange={(v) => setKind(v as any)} options={[{ value: "until", label: tr("ขายเชื่อได้ถึงวันที่") }, { value: "once", label: tr("ครั้งเดียว (บิลเดียว)") }]} />
        </Form.Item>
        {kind === "once" ? (
          <Form.Item label={tr("ยอดสูงสุดของบิล")}><InputNumber min={0.01} value={amount} onChange={(v) => setAmount(Number(v || 0))} style={{ width: 200 }} /></Form.Item>
        ) : (
          <Form.Item label={tr("ถึงวันที่ (ไม่เกิน 3 เดือน)")}><DatePicker value={until} onChange={setUntil} disabledDate={(d) => d.isBefore(dayjs(), "day") || d.isAfter(dayjs().add(92, "day"))} /></Form.Item>
        )}
        <Form.Item label={tr("เหตุผล (ต้องกรอก)")}><Input.TextArea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} /></Form.Item>
      </Form>
    </Modal>
  );
}
