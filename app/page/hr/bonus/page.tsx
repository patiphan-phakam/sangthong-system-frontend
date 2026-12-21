"use client";
// โบนัสประจำปี (HR ช่วงที่ 3 — สิทธิ์ hr.bonus): ตั้งรอบ (ตรุษจีนถึงตรุษจีน) → คำนวณ → ปรับยอดรายคน (มีเหตุผล) → ล็อก · ส่งออก CSV
// กฎ: เต็ม = อัตราต่อวัน × วัน (ค่าเริ่ม 360 × 30) · หักวันละอัตรา เมื่อขาด/ลาที่ประเภท "หักโบนัส" (พักร้อนไม่หัก, ครึ่งวัน/รายชั่วโมง = เต็มวัน) · ใบเตือนใบละ N วัน · ต้องครบ 1 ปี ณ วันจ่าย · ลาออกก่อนวันจ่ายไม่ได้
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, DatePicker, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Statistic, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { askText } from "@/app/lib/pif/leave-ui";
import { baht, DeductList, dmy } from "@/app/lib/pif/bonus-ui";

export default function HrBonus() {
  const api = usePif();
  const { can, loaded } = usePerms("hr");
  const rounds = useLoad<any>(() => (api.ready ? api.hr.get("/bonus/rounds") : null), [api]);
  const [sel, setSel] = useState<string | undefined>();
  const detail = useLoad<any>(() => (api.ready && sel ? api.hr.get(`/bonus/rounds/${sel}`) : null), [api, sel]);
  const [form, setForm] = useState<any | null>(null);
  const [adj, setAdj] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!sel && rounds.data?.rows?.length) setSel(rounds.data.rows[0].id);
  }, [rounds.data, sel]);

  if (loaded && !can("hr.bonus")) return <PageCard title={tr("โบนัสประจำปี")}><Alert type="warning" showIcon message={tr("ไม่มีสิทธิ์จัดการโบนัส")} /></PageCard>;
  const reloadAll = () => { rounds.reload(); detail.reload(); };
  const R = detail.data?.round;
  const draft = R?.status === "draft";
  const act = async (p: Promise<any>, ok: string) => { setBusy(true); const r = await run(p, ok); setBusy(false); if (r) reloadAll(); return r; };

  const exportCsv = async () => {
    const r = await run(api.hr.get(`/bonus/rounds/${R.id}/export.csv`, { responseType: "blob" }));
    if (!r) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r as any);
    a.download = `bonus-${R.periodFrom}-${R.periodTo}.csv`;
    a.click();
  };
  const reopen = async () => {
    const reason = await askText(tr("เปิดรอบกลับมาแก้ — เหตุผล"), true);
    if (reason) act(api.hr.post(`/bonus/rounds/${R.id}/reopen`, { reason }), tr("เปิดรอบแล้ว"));
  };
  const newRound = () => {
    const from = rounds.data?.suggestFrom;
    setForm({ name: "", periodFrom: from ? dayjs(from) : null, periodTo: null, payDate: null, ...rounds.data?.defaults });
  };
  const editRound = () => setForm({ id: R.id, name: R.name, periodFrom: dayjs(R.periodFrom), periodTo: dayjs(R.periodTo), payDate: dayjs(R.payDate), dailyRate: R.dailyRate, fullDays: R.fullDays, warningDays: R.warningDays, poolDays: R.poolDays, poolRequireYears: R.poolRequireYears, note: R.note });

  const lines: any[] = detail.data?.lines || [];
  const eligible = lines.filter((l) => l.eligible).length;

  return (
    <PageCard title={tr("โบนัสประจำปี")} extra={<Button type="primary" onClick={newRound}>{tr("สร้างรอบใหม่")}</Button>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select style={{ minWidth: 280 }} value={sel} onChange={setSel} placeholder={tr("เลือกรอบ")} options={(rounds.data?.rows || []).map((r: any) => ({ value: r.id, label: `${r.name} (${dmy(r.periodFrom)} – ${dmy(r.periodTo)})${r.status === "locked" ? " 🔒" : ""}` }))} />
        {R && (draft ? <Tag color="gold">{tr("ร่าง — ยังแก้ได้")}</Tag> : <Tag color="green">{tr("ล็อกแล้ว")} {R.lockedBy} {dmy(R.lockedAt)}</Tag>)}
      </Space>
      {!rounds.loading && !rounds.data?.rows?.length && <Alert type="info" showIcon message={tr("ยังไม่มีรอบโบนัส — กด \"สร้างรอบใหม่\" แล้วตั้งช่วงนับตรุษจีนถึงตรุษจีน")} />}
      {R && (
        <>
          <Card size="small" style={{ marginBottom: 12 }}>
            <Space wrap size="large">
              <Statistic title={tr("ช่วงนับ")} value={`${dmy(R.periodFrom)} – ${dmy(R.periodTo)}`} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("วันจ่าย")} value={dmy(R.payDate)} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("ยอดเต็ม/คน")} value={`${baht(R.dailyRate * R.fullDays)} (${baht(R.dailyRate)} × ${R.fullDays})`} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("ใบเตือนหัก")} value={`${R.warningDays} ${tr("วัน/ใบ")}`} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("สิทธิ์ลารวม (ไม่หัก)")} value={`${R.poolDays} ${tr("วัน")} · ${tr("ครบ")} ${R.poolRequireYears} ${tr("ปี")}`} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("ได้รับ / ทั้งหมด")} value={`${eligible} / ${lines.length}`} valueStyle={{ fontSize: 16 }} />
              <Statistic title={tr("ยอดรวม")} value={baht(detail.data.total)} suffix={tr("บาท")} valueStyle={{ fontSize: 16 }} />
            </Space>
            <div style={{ marginTop: 12 }}>
              <Space wrap>
                {draft && <Button type="primary" loading={busy} onClick={() => act(api.hr.post(`/bonus/rounds/${R.id}/calculate`), tr("คำนวณแล้ว"))}>{R.calculatedAt ? tr("คำนวณใหม่") : tr("คำนวณ")}</Button>}
                {draft && <Button onClick={editRound}>{tr("แก้รอบ")}</Button>}
                {draft && R.calculatedAt && (
                  <Popconfirm title={tr("ล็อกรอบ = ยอดสุดท้าย แก้ไม่ได้จนกว่าเปิดรอบ (ต้องมีเหตุผล)")} onConfirm={() => act(api.hr.post(`/bonus/rounds/${R.id}/lock`), tr("ล็อกแล้ว"))}>
                    <Button>{tr("ล็อกรอบ")}</Button>
                  </Popconfirm>
                )}
                {!draft && <Button onClick={reopen}>{tr("เปิดรอบกลับมาแก้")}</Button>}
                {!!lines.length && <Button onClick={exportCsv}>{tr("ส่งออก CSV")}</Button>}
                {draft && (
                  <Popconfirm title={tr("ลบรอบนี้และผลคำนวณทั้งหมด?")} onConfirm={async () => { if (await act(api.hr.delete(`/bonus/rounds/${R.id}`), tr("ลบแล้ว"))) setSel(undefined); }}>
                    <Button danger>{tr("ลบรอบ")}</Button>
                  </Popconfirm>
                )}
              </Space>
            </div>
            {draft && R.calculatedAt && <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>{tr("คำนวณล่าสุด")} {dayjs(R.calculatedAt).format("DD/MM/YYYY HH:mm")} {tr("โดย")} {R.calculatedBy} — {tr("ใบลา/ใบเตือน/การลงเวลาที่แก้หลังจากนี้ ต้องกดคำนวณใหม่")}</Typography.Paragraph>}
            {draft && !R.calculatedAt && <Alert style={{ marginTop: 8 }} type="info" showIcon message={tr("ยังไม่ได้คำนวณ")} />}
          </Card>
          <Table
            size="small"
            rowKey="id"
            loading={detail.loading}
            dataSource={lines}
            pagination={{ pageSize: 50, hideOnSinglePage: true }}
            scroll={{ x: 900 }}
            expandable={{ expandedRowRender: (l: any) => <DeductList dates={l.detail?.deductDates} warnings={l.detail?.warnings} />, rowExpandable: (l: any) => l.deductDays > 0 }}
            columns={[
              { title: tr("ชื่อ"), dataIndex: "displayName", render: (v: string, l: any) => <Space direction="vertical" size={0}><span>{v}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{l.department || ""}</Typography.Text></Space> },
              { title: tr("เริ่มงาน"), render: (_: any, l: any) => dmy(l.detail?.startDate) },
              { title: tr("สิทธิ์"), render: (_: any, l: any) => (l.eligible ? <Tag color="green">{tr("ได้")}</Tag> : <Tag color="red" title={l.reason}>{l.reason || tr("ไม่ได้")}</Tag>) },
              { title: tr("ขาด"), dataIndex: "absentDays", align: "right" },
              { title: tr("ลา (หัก)"), dataIndex: "leaveDays", align: "right" },
              { title: tr("ใบเตือน"), dataIndex: "warningCount", align: "right" },
              { title: tr("หัก (บาท)"), dataIndex: "deduction", align: "right", render: baht },
              { title: tr("ปรับ"), dataIndex: "adjust", align: "right", render: (v: number, l: any) => (v ? <span title={l.adjustReason}>{baht(v)}</span> : "-") },
              { title: tr("ยอดจ่าย"), dataIndex: "amount", align: "right", render: (v: number) => <b>{baht(v)}</b> },
              { title: tr("สิทธิ์ลาเหลือ (คืนเงิน)"), align: "right", render: (_: any, l: any) => { const p = l.detail?.pool; if (!p) return "-"; if (!p.eligible) return <Typography.Text type="secondary">{tr("ไม่มีสิทธิ์")}</Typography.Text>; return <span>{p.left}{p.over > 0 && <Typography.Text type="danger"> ({tr("เกิน")} {p.over})</Typography.Text>}</span>; } },
              { title: tr("ใบลารอ"), align: "right", render: (_: any, l: any) => (l.detail?.pendingLeaves ? <Tag color="gold">{l.detail.pendingLeaves}</Tag> : "") },
              ...(draft ? [{ render: (_: any, l: any) => <Button size="small" onClick={() => setAdj({ id: l.id, name: l.displayName, base: l.base, adjust: l.adjust, reason: l.adjustReason || "" })}>{tr("ปรับ")}</Button> }] : []),
            ]}
          />
          {!!detail.data?.history?.length && (
            <Card size="small" title={tr("ประวัติ")} style={{ marginTop: 12 }}>
              {detail.data.history.slice(0, 20).map((h: any, i: number) => (
                <div key={i} style={{ fontSize: 12 }}>
                  {dayjs(h.at).format("DD/MM/YY HH:mm")} · {h.actor} · {h.action}{h.detail?.reason ? ` — ${h.detail.reason}` : ""}
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      <RoundForm value={form} onClose={() => setForm(null)} onSaved={(id) => { setForm(null); rounds.reload(); if (id) setSel(id); detail.reload(); }} />

      <Modal open={!!adj} title={`${tr("ปรับยอด")} ${adj?.name || ""}`} onCancel={() => setAdj(null)} okText={tr("บันทึก")}
        onOk={async () => {
          if (await run(api.hr.patch(`/bonus/lines/${adj.id}`, { adjust: adj.adjust || 0, reason: adj.reason }), tr("บันทึกแล้ว"))) { setAdj(null); detail.reload(); rounds.reload(); }
        }}>
        {adj && (
          <Space direction="vertical" style={{ width: "100%" }}>
            <Typography.Text>{tr("ยอดตามกฎ")}: {baht(adj.base)} {tr("บาท")}</Typography.Text>
            <InputNumber style={{ width: "100%" }} value={adj.adjust} onChange={(v) => setAdj({ ...adj, adjust: v ?? 0 })} addonBefore={tr("ปรับ (+/−)")} addonAfter={tr("บาท")} />
            <Input.TextArea rows={2} maxLength={300} value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} placeholder={tr("เหตุผล (จำเป็นเมื่อปรับ)")} />
            <Typography.Text type="secondary">{tr("ยอดจ่าย")}: {baht(Math.max(0, adj.base + (adj.adjust || 0)))} {tr("บาท")} · {tr("ใส่ 0 = ล้างการปรับ")}</Typography.Text>
          </Space>
        )}
      </Modal>
    </PageCard>
  );
}

function RoundForm({ value, onClose, onSaved }: { value: any | null; onClose: () => void; onSaved: (id?: string) => void }) {
  const api = usePif();
  const [f] = Form.useForm();
  useEffect(() => { if (value) { f.resetFields(); f.setFieldsValue(value); } }, [value, f]);
  const save = async () => {
    const v = await f.validateFields();
    const body = { ...v, periodFrom: v.periodFrom.format("YYYY-MM-DD"), periodTo: v.periodTo.format("YYYY-MM-DD"), payDate: v.payDate.format("YYYY-MM-DD") };
    const r: any = await run(value?.id ? api.hr.patch(`/bonus/rounds/${value.id}`, body) : api.hr.post("/bonus/rounds", body), tr("บันทึกแล้ว"));
    if (r) onSaved(r.id);
  };
  return (
    <Drawer open={!!value} title={value?.id ? tr("แก้รอบโบนัส") : tr("สร้างรอบโบนัส")} onClose={onClose} width={420} extra={<Button type="primary" onClick={save}>{tr("บันทึก")}</Button>}>
      {value?.id && <Alert style={{ marginBottom: 12 }} type="warning" showIcon message={tr("แก้วันที่/อัตรา = ล้างผลคำนวณและยอดปรับรายคน ต้องคำนวณใหม่")} />}
      <Form form={f} layout="vertical">
        <Form.Item name="name" label={tr("ชื่อรอบ")} rules={[{ required: true }]}><Input placeholder={tr("เช่น โบนัสตรุษจีน 2570")} maxLength={120} /></Form.Item>
        <Form.Item name="periodFrom" label={tr("เริ่มนับ (ตรุษจีนปีก่อน)")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} /></Form.Item>
        <Form.Item name="periodTo" label={tr("สิ้นสุดนับ")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} /></Form.Item>
        <Form.Item name="payDate" label={tr("วันจ่าย (ใช้ตรวจครบ 1 ปี / ลาออก)")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} /></Form.Item>
        <Space>
          <Form.Item name="dailyRate" label={tr("อัตราต่อวัน (บาท)")} rules={[{ required: true }]}><InputNumber min={0} /></Form.Item>
          <Form.Item name="fullDays" label={tr("จำนวนวันเต็ม")} rules={[{ required: true }]}><InputNumber min={1} max={366} /></Form.Item>
        </Space>
        <Form.Item name="warningDays" label={tr("ใบเตือนหักใบละกี่วัน")} rules={[{ required: true }]}><InputNumber min={0} max={30} /></Form.Item>
        <Space wrap>
          <Form.Item name="poolDays" label={tr("สิทธิ์ลารวมต่อรอบ (วัน) — ลาไม่เกินนี้ไม่หัก เหลือจ่ายคืน")} rules={[{ required: true }]}><InputNumber min={0} max={60} step={0.5} /></Form.Item>
          <Form.Item name="poolRequireYears" label={tr("มีสิทธิ์เมื่อทำงานครบ (ปี) ณ วันลา")} rules={[{ required: true }]}><InputNumber min={0} max={10} /></Form.Item>
        </Space>
        <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
      </Form>
      <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
        {tr("หักวันละ 1 อัตรา เมื่อขาด หรือลาประเภทที่ตั้ง \"หักโบนัส\" (ตั้งที่ ตั้งค่า HR → ประเภทการลา · พักร้อนไม่หัก) · ลาครึ่งวัน/รายชั่วโมง หักเต็มวัน · สายไม่หัก")}
      </Typography.Paragraph>
    </Drawer>
  );
}
