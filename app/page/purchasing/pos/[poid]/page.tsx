"use client";
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { ArrowLeftOutlined, PrinterOutlined } from "@ant-design/icons";
import { Alert, Button, Descriptions, Form, Input, InputNumber, message, Modal, Space, Spin, Switch, Table, Tabs, Tag, Timeline, Typography } from "antd";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, PO_STATUS, qty } from "@/app/lib/pif/labels";
import { monthsOfSupply } from "@/app/lib/pif/reorder";
import { PageCard } from "@/app/lib/pif/page-card";
import { Photos } from "@/app/lib/pif/returns-ui";
import { useProductNames, useSuppliers } from "@/app/lib/pif/pickers";
import { DecisionPanel } from "../components/decision-panel";
import { OrderReasonNote } from "../../components/order-reason";
import { fromApiLines, LinesEditor, toApiLines } from "../components/lines-editor";
import { ReceiveDrawer, remaining } from "../components/receive-drawer";
import { RejectDrawer } from "../components/reject-drawer";
import { RepRounds } from "../components/rep-rounds";
import { CANCELLABLE, CancelPoModal, FollowUpModal } from "../components/po-actions";

const RECEIVABLE = ["sent", "replied", "agreed", "partially_received"];
const EDITABLE = ["draft", "pending_approval"];

// ขอเหตุผลก่อนทำรายการ (ตีกลับ / ยกเลิก / ปิดยอด)
function askReason(title: string, onOk: (reason: string) => Promise<any>) {
  let reason = "";
  Modal.confirm({
    title,
    content: <Input.TextArea autoFocus rows={3} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />,
    okText: tr("ยืนยัน"),
    cancelText: tr("ยกเลิก"),
    onOk: async () => {
      if (!reason.trim()) {
        message.warning(tr("ใส่เหตุผลก่อน"));
        throw new Error("no reason");
      }
      await onOk(reason.trim());
    },
  });
}

const PHOTO_KIND: Record<string, string> = { invoice: tr("Invoice / ใบส่งของ"), product: tr("สินค้า"), location: tr("จุดวาง"), reject: tr("ของที่ไม่รับ"), other: tr("อื่น ๆ") };

export default function PoDetailPage() {
  const { poid } = useParams() as { poid: string };
  const api = usePif();
  const { can } = usePerms("purchasing");
  const { data: po, loading, reload } = useLoad<any>(() => (api.ready ? api.purchasing.get(`/pos/${poid}`) : null), [api, poid]);
  const names = useProductNames([...(po?.lines || []).map((l: any) => l.proId), ...(po?.rounds || []).flatMap((r: any) => r.lines.flatMap((l: any) => [l.proId, l.subProId])), ...(po?.thread || []).flatMap((e: any) => e.proIds || [])].filter(Boolean));
  const { byId: supById } = useSuppliers();
  const reps = (supById[po?.supplierId]?.departments || []).filter((d) => !po?.departmentId || d.id === po.departmentId).flatMap((d) => d.reps);
  const sp = useSearchParams();
  const [receiveOpen, setReceiveOpen] = useState(sp.get("receive") === "1"); // มาจากรับของไม่มี PO
  const router = useRouter();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [following, setFollowing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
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
    ((approvalMode === "self" || approvalMode === "limit") && can("po.approve")) ||
    (approvalMode === "limit" && settings?.auto_approve_limit && poTotal <= Number(settings.auto_approve_limit));
  const anyReceived = po.lines.some((l: any) => Number(l.receivedBase) > 0);
  const act = (path: string, ok: string, body?: any) => run(api.purchasing.post(`/pos/${poid}/${path}`, body), ok).then((r) => r && reload());

  // เพิ่มสินค้าจากแผงข้อมูล (สินค้าในแผนก) ลงใบนี้ — ใช้จำนวนแนะนำ + หน่วยซื้อหลัก + ราคาซื้อล่าสุด (ระบบคิดดีลให้เองตอนบันทึก)
  const addLine = async (r: any) => (r.suggestedUnits ? doAddLine(r) : askReason(tr("สต๊อกที่มีพอแล้ว ระบบไม่แนะนำให้สั่ง — เหตุผลที่สั่ง"), (reason) => doAddLine(r, reason)));
  const doAddLine = async (r: any, reason?: string) => {
    const unitNum = r.purchaseUnit.num || 1;
    const price = r.lastPrice ? Math.round((r.lastPrice.perBase * unitNum) * 100) / 100 : 0;
    const next = [...fromApiLines(po.lines), { proId: r.proId, unitName: r.purchaseUnit.name, unitNum, qty: r.suggestedUnits || 1, free: 0, price, dealSel: "auto", suggestedBase: r.suggestedBase, coverAfter: monthsOfSupply(r, r.suggestedUnits || 1), orderReason: reason }];
    if (await run(api.purchasing.put(`/pos/${poid}/lines`, { lines: toApiLines(next as any) }), tr("เพิ่มรายการแล้ว (จำนวน {0} {1} — แก้ได้ที่ \"แก้รายการ\")", r.suggestedUnits || 1, r.purchaseUnit.name))) reload();
  };

  const buttons = [
    EDITABLE.includes(st) && can("po.edit") && (
      <Button key="edit" onClick={() => { editForm.setFieldsValue({ lines: fromApiLines(po.lines) }); setEditOpen(true); }}>{tr("แก้รายการ")}</Button>
    ),
    st === "draft" && can("po.submit") && (
      <Button
        key="submit"
        type="primary"
        onClick={() => run<any>(api.purchasing.post(`/pos/${poid}/submit`), tr("ส่งอนุมัติแล้ว")).then((r) => { if (r?.autoApproved) message.success(tr("อนุมัติให้แล้ว ({0})", r.autoReason)); if (r) reload(); })}
      >
        {autoOnSubmit ? tr("บันทึกและอนุมัติ") : tr("ส่งอนุมัติ")}
      </Button>
    ),
    st === "pending_approval" && can("po.approve") && (
      <Button key="approve" type="primary" onClick={() => act("approve", tr("อนุมัติแล้ว"))}>{tr("อนุมัติ")}</Button>
    ),
    st === "pending_approval" && can("po.return") && (
      <Button key="back" onClick={() => askReason(tr("ตีกลับเป็นร่าง"), (reason) => act("return-to-draft", tr("ตีกลับเป็นร่างแล้ว"), { reason }))}>{tr("ตีกลับเป็นร่าง")}</Button>
    ),
    st === "approved" && repFlow === "merged" && can("po.agree") && can("po.send") && (
      <Button key="send-agree" type="primary" onClick={() => run<any>(api.purchasing.post(`/pos/${poid}/send-agree`), tr("ส่งผู้แทนและยืนยันข้อตกลงแล้ว")).then((r) => { if (r?.warning) Modal.warning({ title: tr("ยอดหลังตกลงสูงกว่าที่อนุมัติ"), content: r.warning }); if (r) reload(); })}>{tr("ส่งผู้แทนและยืนยันข้อตกลง")}</Button>
    ),
    st === "approved" && repFlow !== "skip" && can("po.send") && (
      <Button key="send" type={repFlow === "merged" ? "default" : "primary"} onClick={() => router.push(`/page/purchasing/pos/send?ids=${poid}`)}>
        {tr("ส่งผู้แทน (รอผู้แทนตอบ)")}
      </Button>
    ),
    ["sent", "replied"].includes(st) && can("po.agree") && (
      <Button key="agree" onClick={() => run<any>(api.purchasing.post(`/pos/${poid}/agree`), tr("ยืนยันข้อตกลงแล้ว")).then((r) => { if (r?.warning) Modal.warning({ title: tr("ยอดหลังตกลงสูงกว่าที่อนุมัติ"), content: r.warning }); if (r) reload(); })}>{tr("ยืนยันข้อตกลงกับผู้แทน")}</Button>
    ),
    receivable.includes(st) && can("receipt.receive") && (
      <Button key="receive" type="primary" onClick={() => setReceiveOpen(true)}>{tr("รับสินค้า")}</Button>
    ),
    receivable.includes(st) && can("receipt.reject") && (
      <Button key="reject" danger onClick={() => setRejectOpen(true)}>{tr("ไม่รับ / ตีกลับ")}</Button>
    ),
    ["approved", ...RECEIVABLE].includes(st) && can("po.rep_round") && (
      <Button key="follow" onClick={() => setFollowing(true)}>{tr("ตาม PO")}</Button>
    ),
    CANCELLABLE.includes(st) && !anyReceived && can("po.cancel") && (
      <Button key="cancel" danger type="text" onClick={() => setCancelling(true)}>{tr("ยกเลิก PO")}</Button>
    ),
  ].filter(Boolean);

  const saveLines = async () => {
    const v = await editForm.validateFields().catch(() => null);
    if (!v) return;
    const r = await run(api.purchasing.put(`/pos/${poid}/lines`, { lines: toApiLines(v.lines) }), tr("บันทึกรายการแล้ว"));
    if (r) { setEditOpen(false); reload(); }
  };
  const saveCash = async () => {
    const v = await cashForm.validateFields().catch(() => null);
    if (!v) return;
    const r = await run(api.purchasing.put(`/pos/${poid}/cash`, { payCash: !!v.payCash, cashDiscPct: v.cashDiscPct ?? null }), tr("บันทึกแล้ว"));
    if (r) { setCashOpen(false); reload(); }
  };

  // ระหว่างรอ/ได้คำตอบจากผู้แทน ยกส่วนโต้ตอบขึ้นบนสุด
  const talking = ["sent", "replied"].includes(st);
  const conversation = (
    <PageCard title={tr("โต้ตอบกับผู้แทน ({0} รอบ)", po.rounds?.length || 0)}>
      <RepRounds po={po} names={names} reps={reps} canLink={can("replink.manage")} canEdit={can("po.rep_round")} canDecide={can("proposal.decide")} onChanged={reload} />
    </PageCard>
  );

  return (
    <div>
      <PageCard
        title={
          <Space>
            <Link href="/page/purchasing/pos"><ArrowLeftOutlined /></Link>
            {po.no}
            <Tag color={PO_STATUS[st]?.color}>{PO_STATUS[st]?.label || st}</Tag>
            {po.isRetro && <Tag color="volcano">{tr("ไม่มี PO")}</Tag>}
          </Space>
        }
        extra={<Space wrap>{buttons}<Link href={`/print/po/${po.id}`} target="_blank"><Button icon={<PrinterOutlined />}>{tr("พิมพ์ / PDF")}</Button></Link></Space>}
      >
        <Descriptions size="small" column={{ xs: 1, md: 3 }}>
          <Descriptions.Item label={tr("ผู้ขาย")}>{po.supplier ? `${po.supplier.code} · ${po.supplier.name}` : po.supplierId}</Descriptions.Item>
          <Descriptions.Item label={tr("เครดิต")}>{po.supplier?.creditDays ?? 0}{" "}{tr("วัน")}</Descriptions.Item>
          <Descriptions.Item label={tr("สร้างโดย")}>{po.createdBy} · {dateTime(po.createdAt)}</Descriptions.Item>
          <Descriptions.Item label={tr("ยอดก่อนส่วนลด")}>{money(po.totals?.gross)}</Descriptions.Item>
          <Descriptions.Item label={tr("ส่วนลดเงินสด")}>
            <Space>
              {po.payCash ? `${po.totals?.cashPct}% = ${money(po.totals?.cashDisc)}` : tr("ไม่จ่ายสด")}
              {!["partially_received", "fully_received", "closed", "cancelled"].includes(st) && can("po.edit") && (
                <Button size="small" type="link" onClick={() => { cashForm.setFieldsValue({ payCash: po.payCash, cashDiscPct: po.cashDiscPct === null ? undefined : Number(po.cashDiscPct) }); setCashOpen(true); }}>{tr("แก้")}</Button>
              )}
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label={tr("ยอดสุทธิ (ก่อน VAT)")}><b>{money(po.totals?.total)}</b></Descriptions.Item>
          {po.approvedBy && <Descriptions.Item label={tr("อนุมัติโดย")}>{po.approvedBy} · {dateTime(po.approvedAt)}</Descriptions.Item>}
          {po.note && <Descriptions.Item label={tr("หมายเหตุถึงผู้ขาย")}>{po.note}</Descriptions.Item>}
          {po.closeReason && <Descriptions.Item label={tr("เหตุผลปิด/ยกเลิก")}>{po.closeReason}</Descriptions.Item>}
          {po.isRetro && <Descriptions.Item label={tr("รับของไม่มี PO")}>{po.retroReason}{po.retroNote ? ` — ${po.retroNote}` : ""}</Descriptions.Item>}
        </Descriptions>
        {st === "pending_approval" && !can("po.approve") && <Alert type="info" showIcon message={tr("รอผู้อนุมัติ")} style={{ marginTop: 8 }} />}
      </PageCard>

      {talking && conversation}
      <PageCard title={tr("ข้อมูลประกอบการตัดสินใจ")}>
        <DecisionPanel po={po} st={st} onAddLine={addLine} />
      </PageCard>

      <PageCard title={tr("รายการสินค้า")}>
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          dataSource={po.lines}
          scroll={{ x: 900 }}
          columns={[
            { title: "#", dataIndex: "lineNo", width: 40 },
            { title: tr("สินค้า"), render: (_, l: any) => <><div>{names[l.proId] || "…"}</div><Typography.Text type="secondary">{l.proId}</Typography.Text>{l.note && <div style={{ fontSize: 12, color: "#8c8c8c" }}>{l.note}</div>}<OrderReasonNote line={l} /></> },
            { title: tr("หน่วย"), render: (_, l: any) => `${l.unitName} (×${l.unitNum})` },
            { title: tr("สั่ง"), align: "right", render: (_, l: any) => qty(Number(l.qtyBase) / l.unitNum) },
            { title: tr("แถม"), align: "right", render: (_, l: any) => qty(Number(l.freeBase) / l.unitNum) },
            { title: tr("ราคา/หน่วย"), align: "right", render: (_, l: any) => money(Number(l.netPrice) * l.unitNum) },
            { title: tr("รับแล้ว"), align: "right", render: (_, l: any) => qty(Number(l.receivedBase) / l.unitNum) },
            { title: tr("ค้าง"), align: "right", render: (_, l: any) => (l.closed ? <Tag>{tr("ปิดแล้ว")}</Tag> : qty(remaining(l) / l.unitNum)) },
            {
              title: tr("ดีล"),
              render: (_, l: any) =>
                l.freeOfLineId ? <Tag color="gold">{tr("ของแถมจากดีล")}</Tag> : l.dealSnapshot ? <Tag color="green">{l.dealSnapshot.name}{l.dealSnapshot.discPct ? tr(" ลด {0}%", Number(l.dealSnapshot.discPct).toFixed(1)) : ""}</Tag> : l.dealSel === "none" ? <Typography.Text type="secondary">{tr("ไม่ใช้")}</Typography.Text> : null,
            },
            { title: tr("วันส่ง"), dataIndex: "eta", render: day },
            {
              title: "",
              render: (_, l: any) =>
                receivable.includes(st) && !l.closed && remaining(l) > 0 && can("po.close_line") ? (
                  <Button size="small" type="link" danger onClick={() => askReason(tr("ปิดยอดค้าง {0}", names[l.proId] || l.proId), (reason) => act(`lines/${l.id}/close`, tr("ปิดยอดค้างแล้ว"), { reason }))}>{tr("ปิดยอดค้าง")}</Button>
                ) : l.closeReason ? (
                  <Typography.Text type="secondary">{l.closeReason}</Typography.Text>
                ) : null,
            },
          ]}
        />
      </PageCard>

      {!talking && conversation}

      <PageCard title={tr("ประวัติ")}>
        <Tabs
          items={[
            {
              key: "receipts",
              label: tr("ใบรับ ({0})", po.receipts?.length || 0),
              children: (
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={po.receipts || []}
                  expandable={{
                    expandedRowRender: (g: any) => (
                      <Table scroll={{ x: "max-content" }}
                        rowKey="id"
                        size="small"
                        pagination={false}
                        dataSource={g.lines}
                        columns={[
                          { title: tr("สินค้า"), render: (_, x: any) => <>{names[x.proId] || x.proId}<div style={{ fontSize: 12, color: "#888" }}>{x.proId}</div></> },
                          { title: tr("จำนวน (หน่วยย่อย)"), dataIndex: "qtyBase", align: "right", render: qty },
                          { title: tr("ราคา/หน่วยย่อย"), dataIndex: "unitPrice", align: "right", render: money },
                          { title: tr("ล็อต"), dataIndex: "lotNo" },
                          { title: tr("หมดอายุ"), dataIndex: "expDate", render: day },
                          { title: tr("จุดวาง"), dataIndex: "locationCode" },
                          { title: tr("ความต่าง"), render: (_, x: any) => (x.exceptions || []).map((e: string) => <Tag key={e}>{trMsg(e)}</Tag>) },
                          { title: tr("เหตุผล"), dataIndex: "reason" },
                        ]}
                      />
                    ),
                  }}
                  columns={[
                    { title: tr("เลขที่"), dataIndex: "no" },
                    { title: "Invoice", dataIndex: "invoiceNo" },
                    { title: tr("รับโดย"), dataIndex: "receivedBy" },
                    { title: tr("อนุมัติโดย"), dataIndex: "approvedBy" },
                    { title: tr("เมื่อ"), dataIndex: "receivedAt", render: dateTime },
                  ]}
                />
              ),
            },
            {
              key: "rejections",
              label: tr("ไม่รับ/ตีกลับ ({0})", po.rejections?.length || 0),
              children: (
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={(po.rejections || []).flatMap((r: any) => r.lines.map((x: any) => ({ ...x, no: r.no, at: r.at, by: r.by })))}
                  columns={[
                    { title: tr("เลขที่"), dataIndex: "no" },
                    { title: tr("สินค้า"), render: (_, x: any) => <>{names[x.proId] || x.proId}<div style={{ fontSize: 12, color: "#888" }}>{x.proId}</div></> },
                    { title: tr("จำนวน (หน่วยย่อย)"), dataIndex: "qtyBase", align: "right", render: qty },
                    { title: tr("เหตุผล"), dataIndex: "reasonCode" },
                    { title: tr("หลังจากนี้"), dataIndex: "after", render: (v) => (v === "close" ? tr("ปิดยอดค้าง") : tr("ให้ส่งใหม่")) },
                    { title: tr("หมายเหตุ"), dataIndex: "note" },
                    { title: tr("โดย"), dataIndex: "by" },
                    { title: tr("เมื่อ"), dataIndex: "at", render: dateTime },
                  ]}
                />
              ),
            },
            {
              key: "shipments",
              label: tr("ผู้แทนแจ้งจัดส่ง ({0})", po.shipments?.length || 0),
              children: po.shipments?.length ? (
                <Table scroll={{ x: "max-content" }}
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={po.shipments}
                  columns={[
                    { title: tr("เลขที่บิล"), dataIndex: "invoiceNo" },
                    { title: tr("ขนส่ง / เลขพัสดุ"), render: (_: any, s: any) => `${s.carrier || "-"}${s.trackingNo ? ` · ${s.trackingNo}` : ""}` },
                    { title: tr("วันที่ส่ง"), dataIndex: "shippedDate", render: day },
                    { title: tr("คาดว่าถึง"), dataIndex: "etaDate", render: day },
                    { title: tr("หมายเหตุ"), dataIndex: "note" },
                    { title: tr("แจ้งเมื่อ"), dataIndex: "createdAt", render: dateTime },
                  ]}
                />
              ) : <Typography.Text type="secondary">{tr("ผู้แทนยังไม่แจ้งจัดส่ง — แจ้งได้จากลิงก์ผู้แทนหลังร้านยืนยันข้อตกลง")}</Typography.Text>,
            },
            {
              key: "photos",
              label: tr("รูปแนบ ({0})", po.attachments?.length || 0),
              children: po.attachments?.length ? (
                <Space direction="vertical">
                  {Object.entries(PHOTO_KIND).map(([k, label]) => {
                    const ids = po.attachments.filter((x: any) => x.kind === k).map((x: any) => x.storageKey);
                    return ids.length ? <div key={k}><Typography.Text strong>{label}</Typography.Text><Photos ids={ids} size={80} service="purchasing" /></div> : null;
                  })}
                </Space>
              ) : <Typography.Text type="secondary">{tr("ยังไม่มีรูป — แนบได้ตอนรับสินค้า / ไม่รับ")}</Typography.Text>,
            },
            {
              key: "history",
              label: tr("ทุกการกระทำ ({0})", po.history?.length || 0),
              children: (
                <Timeline
                  items={(po.history || []).map((h: any) => ({
                    children: (
                      <>
                        <b>{h.action}</b> · {h.actor} · <Typography.Text type="secondary">{dateTime(h.at)}</Typography.Text>
                        {h.detail?.reason && <div>{tr("เหตุผล:")}{" "}{h.detail.reason}</div>}
                      </>
                    ),
                  }))}
                />
              ),
            },
          ]}
        />
      </PageCard>

      <FollowUpModal po={following ? po : null} onClose={() => setFollowing(false)} onDone={reload} />
      <CancelPoModal po={cancelling ? po : null} onClose={() => setCancelling(false)} onDone={reload} />
      <ReceiveDrawer po={po} names={names} open={receiveOpen} onClose={() => setReceiveOpen(false)} onDone={() => { setReceiveOpen(false); reload(); }} />
      <RejectDrawer po={po} names={names} open={rejectOpen} onClose={() => setRejectOpen(false)} onDone={() => { setRejectOpen(false); reload(); }} />

      <Modal title={tr("แก้รายการ {0}", po.no)} open={editOpen} width={1150} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={saveLines} onCancel={() => setEditOpen(false)} destroyOnClose>
        <Form form={editForm} layout="vertical">
          <LinesEditor form={editForm} reasons />
        </Form>
      </Modal>

      <Modal title={tr("ส่วนลดเงินสด / จ่ายเร็ว (ทั้งใบ)")} open={cashOpen} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={saveCash} onCancel={() => setCashOpen(false)} destroyOnClose>
        <Form form={cashForm} layout="vertical">
          <Form.Item name="payCash" label={tr("จ่ายเงินสด / จ่ายเร็ว")} valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="cashDiscPct" label={tr("ส่วนลด % (ว่าง = ใช้ตามดีล)")}>
            <InputNumber min={0} max={100} addonAfter="%" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

