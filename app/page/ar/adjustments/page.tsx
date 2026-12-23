"use client";
// เอกสารตัดหนี้ลูกหนี้ (ช่วงที่ 2): คำขอคืนเงินรออนุมัติ (พี่แจ็ค) · หักเครดิต · ปัดเศษ · หนี้สูญ · เช็คคืน — กดแถวดู/อนุมัติ/ยกเลิก
// API: GET /ar/settlements, GET/PUT /ar/settings (service finance)
import { tr } from "@/app/lib/pif/i18n";
import { Button, Input, InputNumber, Segmented, Select, Space, Table, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { openRow, tableEmpty } from "@/app/lib/pif/table-ui";
import { SETTLE_KIND, SETTLE_STATUS, SettlementModal } from "@/app/lib/pif/ar-ui";

export default function ArAdjustmentsPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const [status, setStatus] = useState("requested");
  const [kind, setKind] = useState<string>();
  const list = useLoad<any[]>(() => (api.ready ? api.finance.get("/ar/settlements", { params: { status: status === "all" ? undefined : status, kind } }) : null), [api, status, kind]);
  const settings = useLoad<any>(() => (api.ready ? api.finance.get("/ar/settings") : null), [api]);
  const [max, setMax] = useState<number>();
  const [edges, setEdges] = useState("");
  const [oEdges, setOEdges] = useState("");
  useEffect(() => { if (settings.data) { setMax(settings.data.roundingMax); setEdges((settings.data.agingEdges || []).join(", ")); setOEdges((settings.data.overdueEdges || []).join(", ")); } }, [settings.data]);
  const [openId, setOpenId] = useState<string>();
  return (
    <div>
      <PageCard title={tr("หักเครดิต / คืนเงิน / ปัดเศษ / หนี้สูญ")} extra={<Typography.Text type="secondary">{tr("ทำจากหน้าลูกหนี้ต่อร้าน — หน้านี้รวมเอกสารทุกร้าน")}</Typography.Text>}>
        <Space wrap style={{ marginBottom: 12 }}>
          <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "requested", label: tr("คืนเงินรออนุมัติ") }, { value: "done", label: tr("ทำแล้ว") }, { value: "rejected,void", label: tr("ไม่อนุมัติ / ยกเลิก") }, { value: "all", label: tr("ทั้งหมด") }]} />
          <Select allowClear placeholder={tr("ทุกชนิด")} value={kind} onChange={setKind} style={{ width: 200 }} options={Object.entries(SETTLE_KIND).map(([value, label]) => ({ value, label }))} />
        </Space>
        <Table
          rowKey="id" loading={list.loading} dataSource={list.data || []} pagination={{ pageSize: 50 }} scroll={{ x: "max-content" }} locale={tableEmpty(list, tr("ยังไม่มีเอกสารตัดหนี้"))}
          rowClassName={() => "row-clickable"} onRow={(r: any) => openRow(() => setOpenId(r.id))}
          columns={[
            { title: tr("เลขที่"), dataIndex: "no" },
            { title: tr("ชนิด"), dataIndex: "kind", render: (v) => SETTLE_KIND[v] || v },
            { title: tr("ร้าน"), render: (_, r: any) => <><b>{r.customerName}</b><br /><Typography.Text type="secondary">{r.customerCode}</Typography.Text></> },
            { title: tr("วันที่"), dataIndex: "requestedAt", render: dateTime },
            { title: tr("ยอด"), dataIndex: "amount", align: "right", render: money },
            { title: tr("เหตุผล"), dataIndex: "reason", render: (v) => <Typography.Text type="secondary">{v || ""}</Typography.Text> },
            { title: tr("หลักฐาน"), dataIndex: "attachments", align: "right", render: (v, r: any) => (r.kind === "refund" ? (v ? v : <Tag color="red">{tr("ยังไม่แนบ")}</Tag>) : "") },
            { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={SETTLE_STATUS[v]?.color}>{SETTLE_STATUS[v]?.label}</Tag> },
            { title: tr("ขอ / อนุมัติ"), render: (_, r: any) => `${r.requestedBy}${r.decidedBy && r.decidedBy !== r.requestedBy ? ` / ${r.decidedBy}` : ""}` },
          ]}
        />
      </PageCard>
      <PageCard title={tr("ตั้งค่าลูกหนี้")}>
        <Space wrap>
          {tr("ปัดเศษส่วนขาดได้ไม่เกิน")}
          <InputNumber min={0} max={1000} value={max} onChange={(v) => setMax(Number(v ?? 0))} disabled={!can("ar.settings")} style={{ width: 120 }} /> {tr("บาท")}
          {can("ar.settings") && <Button onClick={async () => { if (await run(api.finance.put("/ar/settings", { roundingMax: max }), tr("บันทึกแล้ว"))) settings.reload(); }}>{tr("บันทึก")}</Button>}
        </Space>
        <Space wrap style={{ marginTop: 12 }}>
          {tr("ช่วงอายุหนี้ (ขอบบนแต่ละช่อง วัน นับจากวันที่บิล)")}
          <Input value={edges} onChange={(e) => setEdges(e.target.value)} disabled={!can("ar.settings")} placeholder="7, 14, 21, 30" style={{ width: 200 }} />
          {can("ar.settings") && <Button onClick={async () => { const agingEdges = edges.split(/[,\s]+/).filter(Boolean).map(Number); if (await run(api.finance.put("/ar/settings", { agingEdges }), tr("บันทึกแล้ว"))) settings.reload(); }}>{tr("บันทึก")}</Button>}
          <Typography.Text type="secondary">{tr("เช่น 7, 14, 21, 30 → 1–7 / 8–14 / 15–21 / 22–30 / เกิน 30 วัน")}</Typography.Text>
        </Space>
        <Space wrap style={{ marginTop: 12 }}>
          {tr("ช่องเกินกำหนด รายงานลูกหนี้ค้างชำระ (ขอบบน วัน นับจากวันครบกำหนด)")}
          <Input value={oEdges} onChange={(e) => setOEdges(e.target.value)} disabled={!can("ar.settings")} placeholder="7, 14, 21" style={{ width: 200 }} />
          {can("ar.settings") && <Button onClick={async () => { const overdueEdges = oEdges.split(/[,\s]+/).filter(Boolean).map(Number); if (await run(api.finance.put("/ar/settings", { overdueEdges }), tr("บันทึกแล้ว"))) settings.reload(); }}>{tr("บันทึก")}</Button>}
          <Typography.Text type="secondary">{tr("เช่น 7, 14, 21 → เกินกำหนด 1–7 / 8–14 / 15–21 / เกิน 21 วัน (แบบ Membersoft)")}</Typography.Text>
        </Space>
      </PageCard>
      <SettlementModal id={openId} onClose={() => setOpenId(undefined)} onChange={() => list.reload()} />
    </div>
  );
}
