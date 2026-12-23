"use client";
// ลงเวลาของฉัน (มือถือ) — VAL-0013 H-01–H-04, VAL-0015 R15-H1–H3
// ต้องผ่าน: มือถือที่ HR อนุมัติแล้ว + อยู่ในรัศมีจุดลงเวลา (GPS) + ถ่ายรูปหน้า · เวลาที่บันทึก = เวลาเซิร์ฟเวอร์
// ลืมลง/ลงผิด → ขอแก้เวลา (หัวหน้า/HR อนุมัติ)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, DatePicker, Form, Input, Modal, Select, Space, Table, Tag, TimePicker, Typography } from "antd";
import { AimOutlined, EnvironmentOutlined, MobileOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { LoadState } from "@/app/lib/pif/load-state";
import { deviceKey, deviceLabel, distanceM, FaceCamera, FaceCameraRef, getPosition, hhmm, KIND_LABEL, Pos, SOURCE_LABEL, STATUS_COLOR, STATUS_LABEL } from "@/app/lib/pif/hr-ui";

const KIND_COLOR: Record<string, string> = { in: "green", out: "red", break_start: "orange", break_end: "blue" };

export default function HrPunch() {
  const api = usePif();
  const [key, setKey] = useState("");
  useEffect(() => setKey(deviceKey()), []);
  const today = useLoad<any>(() => (api.ready && key ? api.hr.get(`/me/today?deviceKey=${key}`) : null), [api, key]);
  const t = today.data;
  const [pos, setPos] = useState<Pos | null>(null);
  const [posErr, setPosErr] = useState("");
  const [busy, setBusy] = useState("");
  const cam = useRef<FaceCameraRef>(null);
  const [corr, setCorr] = useState(false);

  const [locating, setLocating] = useState(false);
  const locate = async () => {
    setPosErr("");
    setLocating(true);
    try {
      setPos(await getPosition());
    } catch (e: any) {
      setPosErr(e.message);
      setPos(null);
    }
    setLocating(false);
  };
  useEffect(() => {
    if (t?.device?.status === "active") locate();
  }, [t?.device?.status]);

  const site = t?.site;
  const dist = pos && site ? distanceM(pos, site) : null;
  const inside = dist !== null && dist <= site.radiusM && pos!.accuracy <= (t?.maxAccuracyM ?? 100);
  // ป้ายสถานะตำแหน่ง (เงื่อนไขเดียวกับฝั่ง API: GPS แม่นพอก่อน แล้วค่อยดูระยะ)
  const geo = locating
    ? { key: "locating", label: tr("กำลังหาตำแหน่ง…"), color: "processing" }
    : !pos || dist === null
      ? posErr ? { key: "none", label: tr("ไม่ได้ตำแหน่ง"), color: "error" } : null
      : pos.accuracy > (t?.maxAccuracyM ?? 100)
        ? { key: "weak", label: tr("GPS ยังไม่แม่น"), color: "warning" }
        : inside
          ? { key: "inside", label: tr("อยู่ในจุดลงเวลา"), color: "success" }
          : { key: "outside", label: tr("นอกจุดลงเวลา"), color: "error" };

  const punch = async (kind: string) => {
    const photo = cam.current?.capture();
    if (!photo) return Modal.error({ title: tr("ยังไม่ได้ภาพจากกล้อง"), content: tr("เปิดกล้องหน้าแล้วลองใหม่") });
    setBusy(kind);
    let p = pos;
    // ใช้ตำแหน่งล่าสุดไม่เกิน 30 วิ ไม่งั้นหาใหม่
    if (!p || Date.now() - p.at > 30000) {
      try {
        p = await getPosition();
        setPos(p);
      } catch (e: any) {
        setBusy("");
        return Modal.error({ title: tr("หาตำแหน่งไม่ได้"), content: e.message });
      }
    }
    const r = await run(api.hr.post("/punch", { kind, lat: p.lat, lng: p.lng, accuracy: p.accuracy, deviceKey: key, photo }), `${tr(KIND_LABEL[kind])} ${tr("แล้ว")}`);
    setBusy("");
    if (r) today.reload();
  };

  const requestDevice = async () => {
    (await run(api.hr.post("/devices/request", { deviceKey: key, label: deviceLabel() }), tr("ส่งคำขอแล้ว — รอ HR อนุมัติ"))) && today.reload();
  };

  // โหลดไม่สำเร็จ (เช่น เน็ตหลุด) ≠ ไม่มีทะเบียนพนักงาน — แยกด้วย LoadState
  if (!t) return <PageCard title={tr("ลงเวลา")}><LoadState load={today} empty={<Alert type="warning" showIcon message={tr("ยังไม่มีทะเบียนพนักงานของผู้ใช้นี้ — แจ้ง HR")} />}>{() => null}</LoadState></PageCard>;

  const dev = t.device?.status;
  return (
    <PageCard title={`${tr("ลงเวลา")} — ${t.employee.nickname || t.employee.displayName}`} extra={<Button onClick={() => setCorr(true)}>{tr("ขอแก้เวลา / ลืมลง")}</Button>}>
      <Space direction="vertical" style={{ width: "100%", maxWidth: 480 }} size="middle">
        <Card size="small">
          <Space wrap>
            <Typography.Text strong>{dayjs(t.date).format("DD/MM/YYYY")}</Typography.Text>
            {t.schedule && <Typography.Text type="secondary">{tr("เวลางาน")} {t.schedule.startTime}–{t.schedule.endTime}</Typography.Text>}
            <Tag color={STATUS_COLOR[t.summary.status]}>{tr(STATUS_LABEL[t.summary.status])}</Tag>
            {t.summary.lateMinutes > 0 && <Tag color="orange">{tr("สาย")} {t.summary.lateMinutes} {tr("นาที")}</Tag>}
            {(t.summary.leaves || []).map((x: string) => <Tag key={x} color="purple">{x}</Tag>)}
          </Space>
        </Card>

        {t.employee.status !== "active" && <Alert type="error" showIcon message={tr("พนักงานลาออกแล้ว ลงเวลาไม่ได้")} />}

        {dev !== "active" ? (
          <Card size="small" title={<><MobileOutlined /> {tr("ผูกมือถือเครื่องนี้")}</>}>
            {dev === "pending" ? (
              <Alert type="info" showIcon message={tr("ส่งคำขอแล้ว — รอ HR อนุมัติ")} description={tr("อนุมัติแล้วกลับมาหน้านี้ (รีเฟรช)")} action={<Button size="small" onClick={today.reload}>{tr("รีเฟรช")}</Button>} />
            ) : (
              <Space direction="vertical">
                {(dev === "revoked" || dev === "rejected") && <Alert type="warning" showIcon message={`${tr(dev === "revoked" ? tr("เครื่องนี้ถูกยกเลิก") : tr("คำขอไม่ผ่าน"))}${t.device.reason ? `: ${t.device.reason}` : ""}`} />}
                <Typography.Text>{tr("ลงเวลาได้จากมือถือที่ HR อนุมัติเท่านั้น (1 คน 1 เครื่อง) — ใช้เครื่องนี้ประจำแล้วกดขอผูก")}</Typography.Text>
                <Button type="primary" onClick={requestDevice}>{tr("ขอผูกเครื่องนี้")}</Button>
              </Space>
            )}
          </Card>
        ) : (
          <>
            <FaceCamera ref={cam} />
            {/* สถานะตำแหน่งก่อนกด — ระบบตรวจซ้ำตอนบันทึกเสมอ (ลงนอกจุดจะถูกปฏิเสธและบันทึกประวัติ จึงไม่ปิดปุ่ม แค่บอกให้ชัด) */}
            <Card size="small">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <EnvironmentOutlined />
                    {site ? <Typography.Text strong>{site.name}</Typography.Text> : <Typography.Text type="danger">{tr("ยังไม่ได้ตั้งจุดลงเวลา — แจ้ง HR")}</Typography.Text>}
                    {site && geo && <Tag color={geo.color} style={{ marginInlineEnd: 0 }}>{tr(geo.label)}</Tag>}
                  </div>
                  {site && (
                    <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                      {pos && dist !== null ? `${tr("ห่างจากจุด")} ${dist} ${tr("ม.")} · ${tr("รัศมี")} ${site.radiusM} ${tr("ม.")} · GPS ±${pos.accuracy} ${tr("ม.")}` : `${tr("รัศมี")} ${site.radiusM} ${tr("ม.")}`}
                    </Typography.Text>
                  )}
                  {posErr && <div><Typography.Text type="danger" style={{ fontSize: 13 }}>{posErr}</Typography.Text></div>}
                  {!t.employee.geoCheck && <div><Typography.Text type="secondary" style={{ fontSize: 13 }}>{tr("คุณได้รับยกเว้นการเช็กตำแหน่ง")}</Typography.Text></div>}
                </div>
                <Button size="small" icon={<AimOutlined />} loading={locating} onClick={locate}>{tr("หาตำแหน่งใหม่")}</Button>
              </div>
            </Card>
            {/* ปุ่มลงเวลาเต็มความกว้าง — "ออกงาน" เป็นปุ่มหลักปกติ ไม่ใช่สีแดง (ไม่ใช่การลบ) */}
            <div className={`grid gap-3 ${t.next.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
              {t.next.map((k: string) => (
                <Button key={k} type={k === "in" || k === "out" ? "primary" : "default"} size="large" block style={{ height: 56, fontSize: 18 }} loading={busy === k} disabled={!!busy || t.employee.status !== "active"} onClick={() => punch(k)}>
                  {tr(KIND_LABEL[k])}
                </Button>
              ))}
            </div>
            {site && t.employee.geoCheck && geo?.key === "outside" && (
              <Typography.Text type="danger" style={{ fontSize: 13 }}>{tr("ยังไม่อยู่ในจุดลงเวลา — เข้าใกล้จุดแล้วกด \"หาตำแหน่งใหม่\" ก่อนลงเวลา")}</Typography.Text>
            )}
            {site && t.employee.geoCheck && geo?.key === "weak" && (
              <Typography.Text type="warning" style={{ fontSize: 13 }}>{tr("GPS ยังไม่แม่น — ออกไปที่โล่งแล้วกด \"หาตำแหน่งใหม่\"")}</Typography.Text>
            )}
          </>
        )}

        <Card size="small" title={tr("วันนี้")}>
          {t.punches.length ? (
            <Space direction="vertical">
              {t.punches.map((p: any) => (
                <Space key={p.id}>
                  <Tag color={KIND_COLOR[p.kind]}>{tr(KIND_LABEL[p.kind])}</Tag>
                  <Typography.Text strong>{hhmm(p.at)}</Typography.Text>
                  {p.source !== "self" && <Tag>{tr(SOURCE_LABEL[p.source])}</Tag>}
                </Space>
              ))}
            </Space>
          ) : (
            <Typography.Text type="secondary">{tr("ยังไม่ได้ลงเวลา")}</Typography.Text>
          )}
        </Card>

        <History />
      </Space>
      <CorrectionModal open={corr} onClose={() => setCorr(false)} />
    </PageCard>
  );
}

function History() {
  const api = usePif();
  const h = useLoad<any[]>(() => (api.ready ? api.hr.get("/me/history?days=14") : null), [api]);
  const mine = useLoad<any[]>(() => (api.ready ? api.hr.get("/corrections?status=all&mine=1") : null), [api]);
  const cancel = async (id: string) => (await run(api.hr.post(`/corrections/${id}/cancel`), tr("ยกเลิกแล้ว"))) && mine.reload();
  return (
    <>
      <Card size="small" title={tr("ย้อนหลัง 14 วัน")}>
        <Table scroll={{ x: "max-content" }} size="small" rowKey="date" pagination={false} loading={h.loading} dataSource={h.data || []} columns={[
          { title: tr("วันที่"), dataIndex: "date", render: (d) => dayjs(d).format("DD/MM") },
          { title: tr("เข้า"), dataIndex: "firstIn", render: hhmm },
          { title: tr("ออก"), dataIndex: "lastOut", render: hhmm },
          { title: tr("สถานะ"), dataIndex: "status", render: (s, r: any) => <Space size={4} wrap><Tag color={STATUS_COLOR[s]}>{tr(STATUS_LABEL[s])}{r.lateMinutes ? ` · ${tr("สาย")} ${r.lateMinutes}′` : ""}</Tag>{(r.leaves || []).map((x: string) => <Tag key={x} color="purple">{x}</Tag>)}</Space> },
        ]} />
      </Card>
      {!!mine.data?.length && (
        <Card size="small" title={tr("คำขอแก้เวลาของฉัน")}>
          <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={{ pageSize: 5 }} dataSource={mine.data} columns={[
            { title: tr("วันที่"), render: (_, c: any) => `${dayjs(c.workDate).format("DD/MM")} ${tr(KIND_LABEL[c.kind])} ${hhmm(c.requestedAt)}` },
            { title: tr("สถานะ"), dataIndex: "status", render: (s, c: any) => <Space><Tag color={{ pending: "gold", approved: "green", rejected: "red" }[s as string]}>{tr({ pending: tr("รอ"), approved: tr("อนุมัติ"), rejected: tr("ไม่อนุมัติ"), cancelled: tr("ยกเลิก") }[s as string] || s)}</Tag>{c.decisionNote && <Typography.Text type="secondary">{c.decisionNote}</Typography.Text>}</Space> },
            { render: (_, c: any) => c.status === "pending" && <Button size="small" onClick={() => cancel(c.id)}>{tr("ยกเลิก")}</Button> },
          ]} />
        </Card>
      )}
    </>
  );
}

function CorrectionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const v = await form.validateFields();
    setBusy(true);
    const r = await run(api.hr.post("/corrections", { date: v.date.format("YYYY-MM-DD"), kind: v.kind, time: v.time.format("HH:mm"), reason: v.reason }), tr("ส่งคำขอแล้ว"));
    setBusy(false);
    if (r) {
      form.resetFields();
      onClose();
    }
  };
  return (
    <Modal open={open} title={tr("ขอแก้เวลา / ลืมลงเวลา")} onCancel={onClose} onOk={submit} confirmLoading={busy} okText={tr("ส่งคำขอ")} destroyOnClose>
      <Form form={form} layout="vertical" initialValues={{ date: dayjs(), kind: "in" }}>
        <Form.Item name="date" label={tr("วันที่")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isAfter(dayjs(), "day") || d.isBefore(dayjs().subtract(62, "day"))} /></Form.Item>
        <Form.Item name="kind" label={tr("รายการ")} rules={[{ required: true }]}><Select options={Object.entries(KIND_LABEL).map(([value, l]) => ({ value, label: tr(l) }))} /></Form.Item>
        <Form.Item name="time" label={tr("เวลาที่ขอให้ลง")} rules={[{ required: true }]}><TimePicker format="HH:mm" minuteStep={1} /></Form.Item>
        <Form.Item name="reason" label={tr("เหตุผล")} rules={[{ required: true, whitespace: true }]}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
      </Form>
    </Modal>
  );
}
