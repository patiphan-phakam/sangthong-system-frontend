"use client";
// นัดหมาย (ผู้แทน): เลือกบริษัทที่จะนัดในนาม + ผู้รับนัด → กดช่องว่าง → ใส่เรื่อง = นัดได้ทันที (อนุมัติอัตโนมัติ)
// ร้านเลื่อน/ยกเลิกได้เลย — การเปลี่ยนแปลงขึ้นเป็นแจ้งเตือนที่หน้านี้และหน้าแรกจนกด "รับทราบ"
// API: GET /svc/partner/rep/appt/slots?from&to&hostId, GET …/mine, POST …/rep/appt, POST …/:id/cancel, POST …/:id/ack
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { CalendarOutlined, ClockCircleOutlined, EnvironmentOutlined, HistoryOutlined, LeftOutlined, ReloadOutlined, RightOutlined } from "@ant-design/icons";
import { Alert, Button, Col, Empty, Form, Input, Modal, Row, Segmented, Select, Spin, Typography, message } from "antd";
import dayjs from "dayjs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PartnerShell, useRepMe } from "../shell";
import { BRAND, PageHeader, Section } from "../ui";
import { ApptLine, ApptNotice, dayLabel, hm } from "@/app/lib/pif/rep-appt";

const DAYS = 7;
const err = (e: any) => trMsg(e?.response?.data?.message) || tr("ทำรายการไม่สำเร็จ");

function Appointments() {
  const { me } = useRepMe();
  const [repId, setRepId] = useState<string | undefined>(me?.reps[0]?.repId);
  const [hostId, setHostId] = useState<string>("");
  const [start, setStart] = useState(dayjs().startOf("day"));
  const [data, setData] = useState<any>(null);
  const [mine, setMine] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<any>(null);
  const [cancel, setCancel] = useState<any>(null);
  const [form] = Form.useForm();

  const from = start.format("YYYY-MM-DD"), to = start.add(DAYS - 1, "day").format("YYYY-MM-DD");
  const load = useCallback(() => {
    setBusy(true);
    Promise.all([partnerApi.get(`/appt/slots?from=${from}&to=${to}${hostId ? `&hostId=${hostId}` : ""}`), partnerApi.get("/appt/mine")])
      .then(([s, m]) => { setData(s.data); setMine(m.data); })
      .catch((e) => message.error(err(e)))
      .finally(() => setBusy(false));
  }, [from, to, hostId]);
  useEffect(load, [load]);

  const hostName = (id: string) => data?.hosts.find((h: any) => h.id === id)?.displayName || "";
  const byDay = useMemo(() => {
    const m = new Map<string, any[]>();
    for (const s of data?.slots || []) (m.get(dayjs(s.startAt).format("YYYY-MM-DD")) || m.set(dayjs(s.startAt).format("YYYY-MM-DD"), []).get(dayjs(s.startAt).format("YYYY-MM-DD"))!).push(s);
    return m;
  }, [data]);
  const days = Array.from({ length: DAYS }, (_, i) => start.add(i, "day").format("YYYY-MM-DD"));

  const book = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v || !pick) return;
    try {
      await partnerApi.post("/appt", { hostId: pick.hostId, repId, startAt: pick.startAt, topic: v.topic, note: v.note });
      message.success(tr("นัดเรียบร้อย — ร้านได้รับแจ้งแล้ว"));
      setPick(null);
      form.resetFields();
      load();
    } catch (e) {
      message.error(err(e));
      load();
    }
  };
  const doCancel = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      await partnerApi.post(`/appt/${cancel.id}/cancel`, { reason: v.reason });
      message.success(tr("ยกเลิกนัดแล้ว"));
      setCancel(null);
      form.resetFields();
      load();
    } catch (e) {
      message.error(err(e));
    }
  };
  const ack = (id: string) => partnerApi.post(`/appt/${id}/ack`).then(load);

  if (!me) return null;
  if (!me.reps.length) return <Alert type="info" showIcon message={tr("บัญชีนี้ยังไม่ได้ผูกกับบริษัท — ติดต่อร้าน")} />;
  const notices = (mine || []).filter((x) => x.notice);
  const upcoming = (mine || []).filter((x) => x.status === "approved" && dayjs(x.endAt).isAfter(dayjs())).sort((a, b) => a.startAt.localeCompare(b.startAt));
  const past = (mine || []).filter((x) => !upcoming.includes(x)).slice(0, 20);
  return (
    <>
      <PageHeader icon={<CalendarOutlined />} title={tr("นัดหมายกับร้าน")} subtitle={tr("กดเวลาที่ว่าง = นัดได้ทันที ไม่ต้องรออนุมัติ")} extra={<Button icon={<ReloadOutlined />} loading={busy} onClick={load}>{tr("รีเฟรช")}</Button>} />
      {notices.map((x) => <ApptNotice key={x.id} x={x} onAck={ack} />)}
      <Row gutter={16}>
        <Col xs={24} lg={15}>
          <Section title={tr("เลือกเวลาที่ว่าง")} icon={<ClockCircleOutlined />}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
              <span style={{ whiteSpace: "nowrap", color: BRAND.muted }}>{tr("นัดในนาม")}</span>
              <Select style={{ flex: 1, minWidth: 0, maxWidth: 420 }} value={repId} onChange={setRepId} options={me.reps.map((r) => ({ value: r.repId, label: `${r.supplierName} · ${r.departmentName}` }))} />
            </div>
            {data && (data.hosts.length > 1 ? (
              <div style={{ marginBottom: 12, overflowX: "auto" }}>
                <Segmented value={hostId} onChange={(v) => setHostId(String(v))} options={[{ value: "", label: tr("ทุกคน") }, ...data.hosts.map((h: any) => ({ value: h.id, label: h.displayName }))]} />
              </div>
            ) : null)}
            {data?.hosts.filter((h: any) => h.note && (!hostId || h.id === hostId)).map((h: any) => <Typography.Paragraph key={h.id} type="secondary" style={{ fontSize: 12, marginBottom: 4 }}>{h.displayName}: {h.note}</Typography.Paragraph>)}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: BRAND.bg, borderRadius: 10, padding: "6px 8px", marginBottom: 8 }}>
              <Button type="text" icon={<LeftOutlined />} disabled={!start.isAfter(dayjs(), "day")} onClick={() => setStart(start.subtract(DAYS, "day"))} />
              <Typography.Text strong>{dayLabel(from)} – {dayLabel(to)}</Typography.Text>
              <Button type="text" icon={<RightOutlined />} disabled={!!data && start.add(DAYS, "day").isAfter(dayjs().add(data.settings.maxAdvanceDays, "day"))} onClick={() => setStart(start.add(DAYS, "day"))} />
            </div>
            {!data ? <Spin style={{ display: "block", margin: 24 }} /> : !data.hosts.length ? <Empty description={tr("ร้านยังไม่เปิดให้นัด")} /> : (
              <>
                {days.map((d) => {
                  const list = byDay.get(d) || [];
                  return (
                    <div key={d} style={{ padding: "10px 0", borderBottom: "1px solid #f0f3f2", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", opacity: list.length ? 1 : 0.55 }}>
                      <Typography.Text strong style={{ minWidth: 110 }}>{dayLabel(d)}</Typography.Text>
                      {!list.length ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ไม่มีช่องว่าง")}</Typography.Text> : list.map((s) => (
                        <Button key={s.hostId + s.startAt} shape="round" style={{ borderColor: BRAND.primary, color: BRAND.primary }} onClick={() => { form.resetFields(); setPick(s); }}>{hm(s.startAt)}{!hostId && data.hosts.length > 1 ? ` · ${hostName(s.hostId)}` : ""}</Button>
                      ))}
                    </div>
                  );
                })}
                <Typography.Text type="secondary" style={{ display: "block", marginTop: 10, fontSize: 12 }}>{tr("จองได้ล่วงหน้าไม่เกิน {0} วัน และก่อนเวลานัดอย่างน้อย {1} ชม. · กดเวลา = นัดได้ทันที ไม่ต้องรออนุมัติ", data.settings.maxAdvanceDays, data.settings.minLeadHours)}</Typography.Text>
              </>
            )}
          </Section>
        </Col>
        <Col xs={24} lg={9}>
          <Section title={tr("นัดที่จะถึง")} icon={<CalendarOutlined />}>
            {!upcoming.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ยังไม่มีนัด")} /> : upcoming.map((x) => (
              <ApptLine key={x.id} x={x} extra={dayjs(x.startAt).isAfter(dayjs()) && <Button size="small" type="text" danger onClick={() => { form.resetFields(); setCancel(x); }}>{tr("ยกเลิก")}</Button>} />
            ))}
          </Section>
          {!!past.length && <Section title={tr("นัดที่ผ่านมา / ยกเลิก (60 วัน)")} icon={<HistoryOutlined />}>{past.map((x) => <ApptLine key={x.id} x={x} />)}</Section>}
        </Col>
      </Row>
      <Modal open={!!pick} title={tr("ยืนยันนัด")} onCancel={() => setPick(null)} onOk={book} okText={tr("นัดเลย")} cancelText={tr("ยกเลิก")}>
        {pick && (
          <>
            <Typography.Paragraph><b>{dayLabel(pick.startAt)} {hm(pick.startAt)}–{hm(pick.endAt)}</b> · {tr("พบ")} {hostName(pick.hostId)}<br /><EnvironmentOutlined /> {pick.location}{pick.note ? ` · ${pick.note}` : ""}</Typography.Paragraph>
            <Typography.Paragraph type="secondary">{tr("ในนาม")} {me.reps.find((r) => r.repId === repId)?.supplierName}</Typography.Paragraph>
            <Form form={form} layout="vertical">
              <Form.Item name="topic" label={tr("เรื่องที่จะคุย")} rules={[{ required: true, message: tr("ใส่เรื่องที่จะคุย") }]}><Input maxLength={200} placeholder={tr("เช่น แนะนำสินค้าใหม่ / คุยโปรเดือนหน้า")} /></Form.Item>
              <Form.Item name="note" label={tr("รายละเอียดเพิ่มเติม")}><Input.TextArea rows={3} maxLength={1000} /></Form.Item>
            </Form>
          </>
        )}
      </Modal>
      <Modal open={!!cancel} title={tr("ยกเลิกนัด")} onCancel={() => setCancel(null)} onOk={doCancel} okText={tr("ยกเลิกนัด")} okButtonProps={{ danger: true }} cancelText={tr("กลับ")}>
        {cancel && <Typography.Paragraph>{dayLabel(cancel.startAt)} {hm(cancel.startAt)} · {cancel.topic}</Typography.Paragraph>}
        <Form form={form} layout="vertical">
          <Form.Item name="reason" label={tr("เหตุผล (ร้านเห็น)")} rules={[{ required: true, message: tr("ใส่เหตุผล") }]}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export default function Page() {
  return <PartnerShell><Appointments /></PartnerShell>;
}
