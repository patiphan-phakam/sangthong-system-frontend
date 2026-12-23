"use client";
// ใบวางบิลจากผู้ขาย (2026-12-15): เซลล์/พนักงานเก็บเงินนำใบวางบิลมา → ติ๊ก Invoice ที่อยู่ในใบ (ยอดเติมจากระบบ แก้เฉพาะที่ต่าง)
// → ระบบเทียบให้ (ตรง / ยอดต่าง / จ่ายแล้ว / ไม่มีในระบบ) + หนี้ที่ครบกำหนดแต่ไม่อยู่ในใบ → จ่ายตามยอดระบบ (REQ-FINANCE-004 ระบบเป็นตัวตัดสิน)
import { tr } from "@/app/lib/pif/i18n";
import { DollarOutlined, PlusOutlined, StopOutlined } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Checkbox, DatePicker, Descriptions, Drawer, Form, Input, InputNumber, Modal, Segmented, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";
import { Attachments, PayModal, ProofPicker, uploadAttachments } from "@/app/lib/pif/finance-ui";

const r2 = (v: number) => Math.round(v * 100) / 100;
const MATCH: Record<string, { label: string; color: string }> = {
  match: { label: tr("ตรง"), color: "green" },
  diff: { label: tr("ยอดต่าง"), color: "orange" },
  paid: { label: tr("จ่ายแล้ว"), color: "default" },
  not_found: { label: tr("ไม่มีในระบบ"), color: "red" },
};
const STATUS: Record<string, { label: string; color: string }> = { open: { label: tr("รอจ่าย"), color: "blue" }, paid: { label: tr("จ่ายแล้ว"), color: "green" }, void: { label: tr("ยกเลิก"), color: "default" } };

export default function BillingNotesPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const { byId } = useSuppliers();
  const [supplierId, setSupplierId] = useState<string>();
  const [status, setStatus] = useState("open");
  const list = useLoad<any[]>(() => (api.ready ? api.finance.get("/billing-notes", { params: { supplierId, status: status === "all" ? undefined : status } }) : null), [api, supplierId, status]);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const supName = (id: string) => (byId[id] ? `${byId[id].code} · ${byId[id].name}` : "-");

  return (
    <div>
      <PageCard
        title={tr("ใบวางบิลจากผู้ขาย")}
        extra={can("billing_note.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>{tr("รับใบวางบิล")}</Button>}
      >
        <Space wrap>
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
          <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "open", label: tr("รอจ่าย") }, { value: "paid", label: tr("จ่ายแล้ว") }, { value: "void", label: tr("ยกเลิก") }, { value: "all", label: tr("ทั้งหมด") }]} />
        </Space>
        <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
          {tr("ยอดที่ระบบใช้จ่าย = ยอดค้างในระบบ (ถ้าใบวางบิลไม่ตรง ให้ยึดระบบแล้วถามผู้แทน)")}
        </Typography.Paragraph>
      </PageCard>
      <PageCard title={tr("{0} ใบ", list.data?.length ?? 0)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          size="small"
          loading={list.loading}
          dataSource={list.data || []}
          onRow={(r: any) => ({ onClick: () => setOpenId(r.id), style: { cursor: "pointer" } })}
          columns={[
            { title: tr("เลขที่"), dataIndex: "no" },
            { title: tr("ผู้ขาย"), dataIndex: "supplierId", render: supName },
            { title: tr("เลขใบวางบิล"), dataIndex: "supplierNoteNo" },
            { title: tr("วันที่"), dataIndex: "noteDate", render: day },
            { title: tr("ผู้มาเก็บเงิน"), dataIndex: "collector" },
            { title: tr("ยอดตามใบ"), align: "right", render: (_, r: any) => money(r.summary.claimed) },
            { title: tr("ยอดตามระบบ"), align: "right", render: (_, r: any) => <b>{money(r.summary.system)}</b> },
            {
              title: tr("ผลเทียบ"),
              render: (_, r: any) => (
                <Space size={2} wrap>
                  {r.summary.match > 0 && <Tag color="green">{tr("ตรง {0}", r.summary.match)}</Tag>}
                  {r.summary.diff > 0 && <Tag color="orange">{tr("ยอดต่าง {0}", r.summary.diff)}</Tag>}
                  {r.summary.paid > 0 && <Tag>{tr("จ่ายแล้ว {0}", r.summary.paid)}</Tag>}
                  {r.summary.notFound > 0 && <Tag color="red">{tr("ไม่มีในระบบ {0}", r.summary.notFound)}</Tag>}
                  {r.missing?.length > 0 && r.status === "open" && <Tag color="purple">{tr("ครบกำหนดแต่ไม่อยู่ในใบ {0}", r.missing.length)}</Tag>}
                </Space>
              ),
            },
            { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={STATUS[v]?.color}>{tr(STATUS[v]?.label || v)}</Tag> },
          ]}
        />
      </PageCard>
      <CreateNote open={creating} supplierId={supplierId} onClose={() => setCreating(false)} onDone={(id) => { setCreating(false); list.reload(); setOpenId(id); }} />
      <NoteDrawer id={openId} supName={supName} onClose={() => setOpenId(undefined)} onChange={list.reload} />
    </div>
  );
}

// ---------- รับใบวางบิล ----------
function CreateNote({ open, supplierId: initSup, onClose, onDone }: { open: boolean; supplierId?: string; onClose: () => void; onDone: (id: string) => void }) {
  const api = usePif();
  const { byId } = useSuppliers();
  const [form] = Form.useForm();
  const [supplierId, setSupplierId] = useState<string | undefined>(initSup);
  const [noteDate, setNoteDate] = useState(dayjs());
  const payables = useLoad<any[]>(() => (api.ready && supplierId && open ? api.finance.get("/payables", { params: { supplierId } }) : null), [api, supplierId, open]);
  const [picked, setPicked] = useState<Record<string, number>>({}); // payableId → ยอดตามใบ
  const [extra, setExtra] = useState<{ invoiceNo: string; claimed: number | null }[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setSupplierId(initSup); setNoteDate(dayjs()); setExtra([]); setFiles([]); form.resetFields(); } }, [open, initSup, form]);
  // ติ๊กให้ก่อน: ใบที่ครบกำหนดภายในวันวางบิล ยอด = ค้างในระบบ
  useEffect(() => {
    const rows = payables.data || [];
    setPicked(Object.fromEntries(rows.filter((r) => !dayjs(r.dueDate).isAfter(noteDate, "day")).map((r) => [r.id, Number(r.remaining)])));
  }, [payables.data, noteDate]);
  const rows = payables.data || [];
  const lines = [
    ...rows.filter((r) => picked[r.id] !== undefined).map((r) => ({ invoiceNo: r.invoiceNo, claimed: picked[r.id] })),
    ...extra.filter((x) => x.invoiceNo.trim() && Number(x.claimed) > 0).map((x) => ({ invoiceNo: x.invoiceNo.trim(), claimed: Number(x.claimed) })),
  ];
  const total = r2(lines.reduce((s, l) => s + (Number(l.claimed) || 0), 0));
  const reps = supplierId ? (byId[supplierId]?.departments || []).flatMap((d) => d.reps.map((r) => ({ value: r.name, label: `${r.name} · ${d.name}` }))) : [];

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !supplierId) return;
    if (!lines.length) return Modal.warning({ title: tr("ยังไม่ได้เลือก Invoice ในใบวางบิล") });
    setBusy(true);
    const r = await run<any>(api.finance.post("/billing-notes", { supplierId, supplierNoteNo: v.supplierNoteNo, noteDate: noteDate.format("YYYY-MM-DD"), collector: v.collector, note: v.note, lines }), tr("บันทึกใบวางบิลแล้ว"));
    if (r && files.length) await uploadAttachments(api, "billing_note", r.id, "billing_note", files);
    setBusy(false);
    if (r) onDone(r.id);
  };

  return (
    <Drawer title={tr("รับใบวางบิล")} open={open} width={880} onClose={onClose} destroyOnClose extra={<Button type="primary" loading={busy} onClick={save}>{tr("บันทึก ({0} ใบ · {1})", lines.length, money(total))}</Button>}>
      <Form form={form} layout="vertical">
        <Space wrap align="start">
          <Form.Item label={tr("ผู้ขาย")} required>
            <SupplierSelect activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
          </Form.Item>
          <Form.Item label={tr("วันที่วางบิล")}>
            <DatePicker format="DD/MM/YYYY" allowClear={false} value={noteDate} onChange={(d) => d && setNoteDate(d)} />
          </Form.Item>
          <Form.Item name="supplierNoteNo" label={tr("เลขใบวางบิลของบริษัท")}>
            <Input style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="collector" label={tr("ผู้มาเก็บเงิน")}>
            <AutoComplete options={reps} style={{ width: 220 }} placeholder={tr("ชื่อผู้แทน / พนักงานเก็บเงิน")} filterOption />
          </Form.Item>
        </Space>
      </Form>
      {!supplierId ? (
        <Alert type="info" showIcon message={tr("เลือกผู้ขายก่อน")} />
      ) : (
        <>
          <Typography.Text strong>{tr("Invoice ค้างในระบบ — ติ๊กใบที่อยู่ในใบวางบิล (ยอดเติมจากระบบ แก้เฉพาะใบที่บริษัทเรียกไม่ตรง)")}</Typography.Text>
          <Table
            rowKey="id"
            size="small"
            loading={payables.loading}
            dataSource={rows}
            pagination={false}
            scroll={{ y: 360 }}
            rowSelection={{
              selectedRowKeys: Object.keys(picked),
              onChange: (keys) => setPicked(Object.fromEntries((keys as string[]).map((k) => [k, picked[k] ?? Number(rows.find((r) => r.id === k)?.remaining || 0)]))),
            }}
            columns={[
              { title: "Invoice", dataIndex: "invoiceNo" },
              { title: tr("วันที่"), dataIndex: "invoiceDate", render: day },
              { title: tr("ครบกำหนด"), dataIndex: "dueDate", render: (v) => <span style={{ color: dayjs(v).isBefore(dayjs(), "day") ? "#cf1322" : undefined }}>{day(v)}</span> },
              { title: tr("ค้างในระบบ"), dataIndex: "remaining", align: "right", render: money },
              {
                title: tr("ยอดตามใบวางบิล"),
                render: (_, r: any) =>
                  picked[r.id] === undefined ? null : (
                    <Space>
                      <InputNumber min={0.01} value={picked[r.id]} onChange={(v) => setPicked({ ...picked, [r.id]: Number(v) || 0 })} style={{ width: 130 }} />
                      {Math.abs(picked[r.id] - Number(r.remaining)) > 0.01 && <Tag color="orange">{tr("ต่าง {0}", money(r2(picked[r.id] - Number(r.remaining))))}</Tag>}
                    </Space>
                  ),
              },
            ]}
          />
          <div style={{ marginTop: 12 }}>
            <Typography.Text strong>{tr("Invoice ในใบวางบิลที่ไม่มีในระบบ")}</Typography.Text>
            {extra.map((x, i) => (
              <Space key={i} style={{ display: "flex", marginTop: 6 }}>
                <Input placeholder={tr("เลข Invoice")} value={x.invoiceNo} onChange={(e) => setExtra(extra.map((y, j) => (j === i ? { ...y, invoiceNo: e.target.value } : y)))} style={{ width: 200 }} />
                <InputNumber placeholder={tr("ยอด")} min={0.01} value={x.claimed} onChange={(v) => setExtra(extra.map((y, j) => (j === i ? { ...y, claimed: v } : y)))} style={{ width: 140 }} />
                <Button type="text" danger onClick={() => setExtra(extra.filter((_, j) => j !== i))}>{tr("ลบ")}</Button>
              </Space>
            ))}
            <div><Button size="small" type="dashed" icon={<PlusOutlined />} style={{ marginTop: 6 }} onClick={() => setExtra([...extra, { invoiceNo: "", claimed: null }])}>{tr("เพิ่ม Invoice")}</Button></div>
          </div>
          <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
            <Form.Item label={tr("รูปใบวางบิล")}>
              <ProofPicker value={files} onChange={setFiles} />
            </Form.Item>
            <Form.Item name="note" label={tr("หมายเหตุ")}>
              <Input.TextArea rows={2} />
            </Form.Item>
          </Form>
        </>
      )}
    </Drawer>
  );
}

// ---------- ดู / จ่ายตามใบ ----------
function NoteDrawer({ id, supName, onClose, onChange }: { id?: string; supName: (id: string) => string; onClose: () => void; onChange: () => void }) {
  const api = usePif();
  const { can } = usePerms("finance");
  const r = useLoad<any>(() => (api.ready && id ? api.finance.get(`/billing-notes/${id}`) : null), [api, id]);
  const d = r.data;
  const [paying, setPaying] = useState(false);
  const [withMissing, setWithMissing] = useState(false);
  const payItems = useMemo(() => {
    if (!d) return [];
    const ls = d.lines.filter((l: any) => l.match === "match" || l.match === "diff").map((l: any) => ({ id: l.payableId, invoiceNo: l.invoiceNo, dueDate: l.system.dueDate, remaining: l.system.remaining }));
    return withMissing ? [...ls, ...d.missing.map((m: any) => ({ id: m.payableId, invoiceNo: m.invoiceNo, dueDate: m.dueDate, remaining: m.remaining }))] : ls;
  }, [d, withMissing]);
  const doVoid = () => {
    let reason = "";
    Modal.confirm({
      title: tr("ยกเลิกใบวางบิล {0}", d.no),
      content: <Input.TextArea rows={2} placeholder={tr("เหตุผล")} onChange={(e) => (reason = e.target.value)} />,
      okText: tr("ยกเลิกใบ"),
      okButtonProps: { danger: true },
      onOk: async () => { if (await run(api.finance.post(`/billing-notes/${d.id}/void`, { reason }), tr("ยกเลิกแล้ว"))) { r.reload(); onChange(); } },
    });
  };
  return (
    <Drawer title={d ? `${d.no} · ${supName(d.supplierId)}` : ""} open={!!id} width={900} onClose={onClose} destroyOnClose
      extra={d?.status === "open" && (
        <Space>
          {can("billing_note.manage") && <Button danger icon={<StopOutlined />} onClick={doVoid}>{tr("ยกเลิกใบ")}</Button>}
          {can("payment.create") && <Button type="primary" icon={<DollarOutlined />} disabled={!payItems.length} onClick={() => setPaying(true)}>{tr("จ่ายตามยอดระบบ {0}", money(r2(payItems.reduce((s: number, x: any) => s + x.remaining, 0))))}</Button>}
        </Space>
      )}
    >
      {d && (
        <>
          <Descriptions size="small" bordered column={{ xs: 1, md: 3 }} style={{ marginBottom: 12 }}>
            <Descriptions.Item label={tr("เลขใบวางบิล")}>{d.supplierNoteNo || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("วันที่")}>{day(d.noteDate)}</Descriptions.Item>
            <Descriptions.Item label={tr("ผู้มาเก็บเงิน")}>{d.collector || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("ยอดตามใบ")}>{money(d.summary.claimed)}</Descriptions.Item>
            <Descriptions.Item label={tr("ยอดตามระบบ")}><b>{money(d.summary.system)}</b></Descriptions.Item>
            <Descriptions.Item label={tr("สถานะ")}><Tag color={STATUS[d.status]?.color}>{tr(STATUS[d.status]?.label || d.status)}</Tag>{d.voidReason ? ` ${d.voidReason}` : ""}</Descriptions.Item>
            {d.note && <Descriptions.Item label={tr("หมายเหตุ")} span={3}>{d.note}</Descriptions.Item>}
          </Descriptions>
          {Math.abs(d.summary.claimed - d.summary.system) > 0.01 && (
            <Alert style={{ marginBottom: 12 }} type="warning" showIcon message={tr("ยอดตามใบวางบิลต่างจากระบบ {0} — จ่ายตามระบบ แล้วแจ้งผู้แทนตรวจรายการที่ต่าง/ไม่มีในระบบ", money(r2(d.summary.claimed - d.summary.system)))} />
          )}
          <Table scroll={{ x: "max-content" }}
            rowKey="id"
            size="small"
            pagination={false}
            dataSource={d.lines}
            columns={[
              { title: "Invoice", dataIndex: "invoiceNo" },
              { title: tr("ยอดตามใบ"), dataIndex: "claimed", align: "right", render: money },
              { title: tr("ค้างในระบบ"), align: "right", render: (_, l: any) => (l.system ? money(l.system.remaining) : "-") },
              { title: tr("ส่วนต่าง"), align: "right", render: (_, l: any) => (l.match === "diff" ? <span style={{ color: "#d46b08" }}>{money(r2(l.claimed - l.system.remaining))}</span> : "") },
              { title: tr("ครบกำหนด"), render: (_, l: any) => (l.system ? day(l.system.dueDate) : "-") },
              { title: tr("ผล"), dataIndex: "match", render: (v) => <Tag color={MATCH[v]?.color}>{tr(MATCH[v]?.label || v)}</Tag> },
            ]}
          />
          {d.status === "open" && d.missing.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Alert
                type="info"
                showIcon
                message={tr("หนี้ในระบบที่ครบกำหนดแล้วแต่ไม่อยู่ในใบวางบิล {0} ใบ · {1}", d.missing.length, money(r2(d.missing.reduce((s: number, m: any) => s + m.remaining, 0))))}
                description={<>
                  {d.missing.map((m: any) => `${m.invoiceNo} (${money(m.remaining)}, ${day(m.dueDate)})`).join(" · ")}
                  <div><Checkbox checked={withMissing} onChange={(e) => setWithMissing(e.target.checked)}>{tr("จ่ายรวมไปด้วย")}</Checkbox></div>
                </>}
              />
            </div>
          )}
          <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("รูปใบวางบิล / เอกสาร")}</Typography.Title>
          <Attachments entityType="billing_note" entityId={d.id} canUpload={can("attachment.upload") && d.status !== "void"} kinds={["billing_note", "receipt", "other"]} />
          {d.paymentId && <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>{tr("จ่ายแล้ว — ดูหลักฐานการจ่ายที่หน้าเจ้าหนี้ / จ่ายเงิน")}</Typography.Paragraph>}
        </>
      )}
      {d && (
        <PayModal
          open={paying}
          supplierId={d.supplierId}
          title={tr("จ่ายตามใบวางบิล {0} · {1}", d.no, supName(d.supplierId))}
          items={payItems}
          billingNoteId={d.id}
          onClose={() => setPaying(false)}
          onDone={() => { setPaying(false); r.reload(); onChange(); }}
        />
      )}
    </Drawer>
  );
}
