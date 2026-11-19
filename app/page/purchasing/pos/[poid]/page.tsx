"use client";
import { ArrowLeftOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, Descriptions, Form, Input, InputNumber, message, Modal, Space, Spin, Switch, Table, Tabs, Tag, Timeline, Typography } from "antd";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { dateTime, day, money, PO_STATUS, qty } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { Photos } from "@/app/lib/pif/returns-ui";
import { useProductNames, useSuppliers } from "@/app/lib/pif/pickers";
import { DecisionPanel } from "../components/decision-panel";
import { fromApiLines, LinesEditor, toApiLines } from "../components/lines-editor";
import { ReceiveDrawer, remaining } from "../components/receive-drawer";
import { RejectDrawer } from "../components/reject-drawer";
import { RepRounds } from "../components/rep-rounds";

const RECEIVABLE = ["sent", "replied", "agreed", "partially_received"];
const EDITABLE = ["draft", "pending_approval"];

// ขอเหตุผลก่อนทำรายการ (ตีกลับ / ยกเลิก / ปิดยอด)
function askReason(title: string, onOk: (reason: string) => Promise<any>) {
  let reason = "";
  Modal.confirm({
    title,
    content: <Input.TextArea autoFocus rows={3} placeholder="เหตุผล (บังคับ)" onChange={(e) => (reason = e.target.value)} />,
    okText: "ยืนยัน",
    cancelText: "ยกเลิก",
    onOk: async () => {
      if (!reason.trim()) {
        message.warning("ใส่เหตุผลก่อน");
        throw new Error("no reason");
      }
      await onOk(reason.trim());
    },
  });
}

const PHOTO_KIND: Record<string, string> = { invoice: "Invoice / ใบส่งของ", product: "สินค้า", location: "จุดวาง", reject: "ของที่ไม่รับ", other: "อื่น ๆ" };

export default function PoDetailPage() {
  const { poid } = useParams() as { poid: string };
  const api = usePif();
  const { has } = useRoles("purchasing");
  const { data: po, loading, reload } = useLoad<any>(() => (api.ready ? api.purchasing.get(`/pos/${poid}`) : null), [api, poid]);
  const names = useProductNames((po?.lines || []).map((l: any) => l.proId));
  const { byId: supById } = useSuppliers();
  const reps = (supById[po?.supplierId]?.departments || []).filter((d) => !po?.departmentId || d.id === po.departmentId).flatMap((d) => d.reps);
  const sp = useSearchParams();
  const [receiveOpen, setReceiveOpen] = useState(sp.get("receive") === "1"); // มาจากรับของไม่มี PO
  const [rejectOpen, setRejectOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [cashOpen, setCashOpen] = useState(false);
  const [cashForm] = Form.useForm();

  const { data: settings } = useLoad<any>(() => (api.ready ? api.purchasing.get("/settings") : null), [api]);

  if (!po) return <Spin spinning={loading} size="large"><div style={{ height: 300 }} /></Spin>;

  const st = po.status as string;
  const repFlow = (settings?.rep_flow as string) || "merged";
  const approvalMode = (settings?.approval_mode as string) || "self";
  const receivable = repFlow === "skip" ? ["approved", ...RECEIVABLE] : RECEIVABLE;
  const poTotal = Number(po.totals?.total || 0);
  const autoOnSubmit =
    approvalMode === "none" ||
    ((approvalMode === "self" || approvalMode === "limit") && has("approver")) ||
    (approvalMode === "limit" && settings?.auto_approve_limit && poTotal <= Number(settings.auto_approve_limit));
  const anyReceived = po.lines.some((l: any) => Number(l.receivedBase) > 0);
  const act = (path: string, ok: string, body?: any) => run(api.purchasing.post(`/pos/${poid}/${path}`, body), ok).then((r) => r && reload());

  // เพิ่มสินค้าจากแผงข้อมูล (สินค้าในแผนก) ลงใบนี้ — ใช้จำนวนแนะนำ + หน่วยซื้อหลัก + ราคาซื้อล่าสุด (ระบบคิดดีลให้เองตอนบันทึก)
  const addLine = async (r: any) => {
    const unitNum = r.purchaseUnit.num || 1;
    const price = r.lastPrice ? Math.round((r.lastPrice.perBase * unitNum) * 100) / 100 : 0;
    const next = [...fromApiLines(po.lines), { proId: r.proId, unitName: r.purchaseUnit.name, unitNum, qty: r.suggestedUnits || 1, free: 0, price, dealSel: "auto" }];
    if (await run(api.purchasing.put(`/pos/${poid}/lines`, { lines: toApiLines(next as any) }), `เพิ่มรายการแล้ว (จำนวน ${r.suggestedUnits || 1} ${r.purchaseUnit.name} — แก้ได้ที่ "แก้รายการ")`)) reload();
  };

  const buttons = [
    EDITABLE.includes(st) && has("buyer", "approver") && (
      <Button key="edit" onClick={() => { editForm.setFieldsValue({ lines: fromApiLines(po.lines) }); setEditOpen(true); }}>
        แก้รายการ
      </Button>
    ),
    st === "draft" && has("buyer", "approver") && (
      <Button
        key="submit"
        type="primary"
        onClick={() => run<any>(api.purchasing.post(`/pos/${poid}/submit`), "ส่งอนุมัติแล้ว").then((r) => { if (r?.autoApproved) message.success(`อนุมัติให้แล้ว (${r.autoReason})`); if (r) reload(); })}
      >
        {autoOnSubmit ? "บันทึกและอนุมัติ" : "ส่งอนุมัติ"}
      </Button>
    ),
    st === "pending_approval" && has("approver") && (
      <Button key="approve" type="primary" onClick={() => act("approve", "อนุมัติแล้ว")}>อนุมัติ</Button>
    ),
    st === "pending_approval" && has("approver") && (
      <Button key="back" onClick={() => askReason("ตีกลับเป็นร่าง", (reason) => act("return-to-draft", "ตีกลับเป็นร่างแล้ว", { reason }))}>ตีกลับเป็นร่าง</Button>
    ),
    st === "approved" && repFlow === "merged" && has("approver") && (
      <Button key="send-agree" type="primary" onClick={() => run<any>(api.purchasing.post(`/pos/${poid}/send-agree`), "ส่งผู้แทนและยืนยันข้อตกลงแล้ว").then((r) => { if (r?.warning) Modal.warning({ title: "ยอดหลังตกลงสูงกว่าที่อนุมัติ", content: r.warning }); if (r) reload(); })}>
        ส่งผู้แทนและยืนยันข้อตกลง
      </Button>
    ),
    st === "approved" && repFlow !== "skip" && has("buyer", "approver") && (
      <Button key="send" type={repFlow === "merged" ? "default" : "primary"} onClick={() => act("send", "บันทึกส่งผู้แทนแล้ว")}>
        {repFlow === "merged" ? "ส่งผู้แทน (รอผู้แทนตอบ)" : "ส่งผู้แทนแล้ว"}
      </Button>
    ),
    ["sent", "replied"].includes(st) && has("rep_confirm", "approver") && (
      <Button key="agree" onClick={() => run<any>(api.purchasing.post(`/pos/${poid}/agree`), "ยืนยันข้อตกลงแล้ว").then((r) => { if (r?.warning) Modal.warning({ title: "ยอดหลังตกลงสูงกว่าที่อนุมัติ", content: r.warning }); if (r) reload(); })}>ยืนยันข้อตกลงกับผู้แทน</Button>
    ),
    receivable.includes(st) && has("receiver", "approver") && (
      <Button key="receive" type="primary" onClick={() => setReceiveOpen(true)}>รับสินค้า</Button>
    ),
    receivable.includes(st) && has("receiver", "approver") && (
      <Button key="reject" danger onClick={() => setRejectOpen(true)}>ไม่รับ / ตีกลับ</Button>
    ),
    !["partially_received", "fully_received", "closed", "cancelled"].includes(st) && !anyReceived && has("buyer", "approver") && (
      <Button key="cancel" danger type="text" onClick={() => askReason(`ยกเลิก ${po.no}`, (reason) => act("cancel", "ยกเลิกแล้ว", { reason }))}>ยกเลิก PO</Button>
    ),
  ].filter(Boolean);

  const saveLines = async () => {
    const v = await editForm.validateFields().catch(() => null);
    if (!v) return;
    const r = await run(api.purchasing.put(`/pos/${poid}/lines`, { lines: toApiLines(v.lines) }), "บันทึกรายการแล้ว");
    if (r) { setEditOpen(false); reload(); }
  };
  const saveCash = async () => {
    const v = await cashForm.validateFields().catch(() => null);
    if (!v) return;
    const r = await run(api.purchasing.put(`/pos/${poid}/cash`, { payCash: !!v.payCash, cashDiscPct: v.cashDiscPct ?? null }), "บันทึกแล้ว");
    if (r) { setCashOpen(false); reload(); }
  };

  return (
    <div>
      <PageCard
        title={
          <Space>
            <Link href="/page/purchasing/pos"><ArrowLeftOutlined /></Link>
            {po.no}
            <Tag color={PO_STATUS[st]?.color}>{PO_STATUS[st]?.label || st}</Tag>
            {po.isRetro && <Tag color="volcano">ไม่มี PO</Tag>}
          </Space>
        }
        extra={<Space wrap>{buttons}<Link href={`/print/po/${po.id}`} target="_blank"><Button icon={<PrinterOutlined />}>พิมพ์ / PDF</Button></Link></Space>}
      >
        <Descriptions size="small" column={{ xs: 1, md: 3 }}>
          <Descriptions.Item label="ผู้ขาย">{po.supplier ? `${po.supplier.code} · ${po.supplier.name}` : po.supplierId}</Descriptions.Item>
          <Descriptions.Item label="เครดิต">{po.supplier?.creditDays ?? 0} วัน</Descriptions.Item>
          <Descriptions.Item label="สร้างโดย">{po.createdBy} · {dateTime(po.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="ยอดก่อนส่วนลด">{money(po.totals?.gross)}</Descriptions.Item>
          <Descriptions.Item label="ส่วนลดเงินสด">
            <Space>
              {po.payCash ? `${po.totals?.cashPct}% = ${money(po.totals?.cashDisc)}` : "ไม่จ่ายสด"}
              {!["partially_received", "fully_received", "closed", "cancelled"].includes(st) && has("buyer", "approver") && (
                <Button size="small" type="link" onClick={() => { cashForm.setFieldsValue({ payCash: po.payCash, cashDiscPct: po.cashDiscPct === null ? undefined : Number(po.cashDiscPct) }); setCashOpen(true); }}>
                  แก้
                </Button>
              )}
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="ยอดสุทธิ (ก่อน VAT)"><b>{money(po.totals?.total)}</b></Descriptions.Item>
          {po.approvedBy && <Descriptions.Item label="อนุมัติโดย">{po.approvedBy} · {dateTime(po.approvedAt)}</Descriptions.Item>}
          {po.closeReason && <Descriptions.Item label="เหตุผลปิด/ยกเลิก">{po.closeReason}</Descriptions.Item>}
          {po.isRetro && <Descriptions.Item label="รับของไม่มี PO">{po.retroReason}{po.retroNote ? ` — ${po.retroNote}` : ""}</Descriptions.Item>}
        </Descriptions>
        {st === "pending_approval" && !has("approver") && <Alert type="info" showIcon message="รอผู้อนุมัติ" style={{ marginTop: 8 }} />}
      </PageCard>

      <PageCard title="ข้อมูลประกอบการตัดสินใจ">
        <DecisionPanel po={po} st={st} onAddLine={addLine} />
      </PageCard>

      <PageCard title="รายการสินค้า">
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          dataSource={po.lines}
          scroll={{ x: 900 }}
          columns={[
            { title: "#", dataIndex: "lineNo", width: 40 },
            { title: "สินค้า", render: (_, l: any) => <><div>{names[l.proId] || "…"}</div><Typography.Text type="secondary">{l.proId}</Typography.Text></> },
            { title: "หน่วย", render: (_, l: any) => `${l.unitName} (×${l.unitNum})` },
            { title: "สั่ง", align: "right", render: (_, l: any) => qty(Number(l.qtyBase) / l.unitNum) },
            { title: "แถม", align: "right", render: (_, l: any) => qty(Number(l.freeBase) / l.unitNum) },
            { title: "ราคา/หน่วย", align: "right", render: (_, l: any) => money(Number(l.netPrice) * l.unitNum) },
            { title: "รับแล้ว", align: "right", render: (_, l: any) => qty(Number(l.receivedBase) / l.unitNum) },
            { title: "ค้าง", align: "right", render: (_, l: any) => (l.closed ? <Tag>ปิดแล้ว</Tag> : qty(remaining(l) / l.unitNum)) },
            {
              title: "ดีล",
              render: (_, l: any) =>
                l.freeOfLineId ? <Tag color="gold">ของแถมจากดีล</Tag> : l.dealSnapshot ? <Tag color="green">{l.dealSnapshot.name}{l.dealSnapshot.discPct ? ` ลด ${Number(l.dealSnapshot.discPct).toFixed(1)}%` : ""}</Tag> : l.dealSel === "none" ? <Typography.Text type="secondary">ไม่ใช้</Typography.Text> : null,
            },
            { title: "วันส่ง", dataIndex: "eta", render: day },
            {
              title: "",
              render: (_, l: any) =>
                receivable.includes(st) && !l.closed && remaining(l) > 0 && has("buyer", "approver") ? (
                  <Button size="small" type="link" danger onClick={() => askReason(`ปิดยอดค้าง ${names[l.proId] || l.proId}`, (reason) => act(`lines/${l.id}/close`, "ปิดยอดค้างแล้ว", { reason }))}>
                    ปิดยอดค้าง
                  </Button>
                ) : l.closeReason ? (
                  <Typography.Text type="secondary">{l.closeReason}</Typography.Text>
                ) : null,
            },
          ]}
        />
      </PageCard>

      <PageCard title="ประวัติ">
        <Tabs
          items={[
            {
              key: "receipts",
              label: `ใบรับ (${po.receipts?.length || 0})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={po.receipts || []}
                  expandable={{
                    expandedRowRender: (g: any) => (
                      <Table
                        rowKey="id"
                        size="small"
                        pagination={false}
                        dataSource={g.lines}
                        columns={[
                          { title: "สินค้า", render: (_, x: any) => names[x.proId] || x.proId },
                          { title: "จำนวน (หน่วยย่อย)", dataIndex: "qtyBase", align: "right", render: qty },
                          { title: "ราคา/หน่วยย่อย", dataIndex: "unitPrice", align: "right", render: money },
                          { title: "ล็อต", dataIndex: "lotNo" },
                          { title: "หมดอายุ", dataIndex: "expDate", render: day },
                          { title: "จุดวาง", dataIndex: "locationCode" },
                          { title: "ความต่าง", render: (_, x: any) => (x.exceptions || []).map((e: string) => <Tag key={e}>{e}</Tag>) },
                          { title: "เหตุผล", dataIndex: "reason" },
                        ]}
                      />
                    ),
                  }}
                  columns={[
                    { title: "เลขที่", dataIndex: "no" },
                    { title: "Invoice", dataIndex: "invoiceNo" },
                    { title: "รับโดย", dataIndex: "receivedBy" },
                    { title: "อนุมัติโดย", dataIndex: "approvedBy" },
                    { title: "เมื่อ", dataIndex: "receivedAt", render: dateTime },
                  ]}
                />
              ),
            },
            {
              key: "rejections",
              label: `ไม่รับ/ตีกลับ (${po.rejections?.length || 0})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={(po.rejections || []).flatMap((r: any) => r.lines.map((x: any) => ({ ...x, no: r.no, at: r.at, by: r.by })))}
                  columns={[
                    { title: "เลขที่", dataIndex: "no" },
                    { title: "สินค้า", render: (_, x: any) => names[x.proId] || x.proId },
                    { title: "จำนวน (หน่วยย่อย)", dataIndex: "qtyBase", align: "right", render: qty },
                    { title: "เหตุผล", dataIndex: "reasonCode" },
                    { title: "หลังจากนี้", dataIndex: "after", render: (v) => (v === "close" ? "ปิดยอดค้าง" : "ให้ส่งใหม่") },
                    { title: "หมายเหตุ", dataIndex: "note" },
                    { title: "โดย", dataIndex: "by" },
                    { title: "เมื่อ", dataIndex: "at", render: dateTime },
                  ]}
                />
              ),
            },
            {
              key: "rounds",
              label: `ต่อรองกับผู้แทน (${po.rounds?.length || 0} รอบ)`,
              children: <RepRounds po={po} names={names} reps={reps} canEdit={has("buyer", "approver", "rep_confirm")} onChanged={reload} />,
            },
            {
              key: "photos",
              label: `รูปแนบ (${po.attachments?.length || 0})`,
              children: po.attachments?.length ? (
                <Space direction="vertical">
                  {Object.entries(PHOTO_KIND).map(([k, label]) => {
                    const ids = po.attachments.filter((x: any) => x.kind === k).map((x: any) => x.storageKey);
                    return ids.length ? <div key={k}><Typography.Text strong>{label}</Typography.Text><Photos ids={ids} size={80} service="purchasing" /></div> : null;
                  })}
                </Space>
              ) : <Typography.Text type="secondary">ยังไม่มีรูป — แนบได้ตอนรับสินค้า / ไม่รับ</Typography.Text>,
            },
            {
              key: "history",
              label: `ทุกการกระทำ (${po.history?.length || 0})`,
              children: (
                <Timeline
                  items={(po.history || []).map((h: any) => ({
                    children: (
                      <>
                        <b>{h.action}</b> · {h.actor} · <Typography.Text type="secondary">{dateTime(h.at)}</Typography.Text>
                        {h.detail?.reason && <div>เหตุผล: {h.detail.reason}</div>}
                      </>
                    ),
                  }))}
                />
              ),
            },
          ]}
        />
      </PageCard>

      <ReceiveDrawer po={po} names={names} open={receiveOpen} onClose={() => setReceiveOpen(false)} onDone={() => { setReceiveOpen(false); reload(); }} />
      <RejectDrawer po={po} names={names} open={rejectOpen} onClose={() => setRejectOpen(false)} onDone={() => { setRejectOpen(false); reload(); }} />

      <Modal title={`แก้รายการ ${po.no}`} open={editOpen} width={1150} okText="บันทึก" cancelText="ยกเลิก" onOk={saveLines} onCancel={() => setEditOpen(false)} destroyOnClose>
        <Form form={editForm} layout="vertical">
          <LinesEditor form={editForm} />
        </Form>
      </Modal>

      <Modal title="ส่วนลดเงินสด / จ่ายเร็ว (ทั้งใบ)" open={cashOpen} okText="บันทึก" cancelText="ยกเลิก" onOk={saveCash} onCancel={() => setCashOpen(false)} destroyOnClose>
        <Form form={cashForm} layout="vertical">
          <Form.Item name="payCash" label="จ่ายเงินสด / จ่ายเร็ว" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="cashDiscPct" label="ส่วนลด % (ว่าง = ใช้ตามดีล)">
            <InputNumber min={0} max={100} addonAfter="%" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

