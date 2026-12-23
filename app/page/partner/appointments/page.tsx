"use client";
// ตารางนัดผู้แทน (ฝั่งร้าน) — ปฏิทินรายเดือน: ช่วงว่างของผู้รับนัด + นัดที่ผู้แทนจอง (อนุมัติทันที)
// ร้านเลื่อน/ยกเลิกได้เลย ผู้แทนเห็นที่หน้าแรกของเขา · นัดใหม่/ผู้แทนยกเลิก ขึ้นกระดิ่ง จนกดรับทราบ
// ผู้รับนัดแก้ช่วงว่าง/นัดของตัวเองได้ · จัดการผู้รับนัดทุกคน + ค่าตั้ง = สิทธิ์ partner.appointment.manage
// API: /svc/partner/appt/*
import { tr } from "@/app/lib/pif/i18n";
import { dateTime } from "@/app/lib/pif/labels";
import { run, useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { CheckOutlined, LeftOutlined, PlusOutlined, RightOutlined, SettingOutlined, TeamOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Descriptions, Drawer, Form, Input, InputNumber, Modal, Radio, Select, Space, Switch, Table, Tag, TimePicker, Timeline, Tooltip, Typography } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useMemo, useState } from "react";

const WD = [tr("จ."), tr("อ."), tr("พ."), tr("พฤ."), tr("ศ."), tr("ส."), tr("อา.")];
const MONTH = [tr("มกราคม"), tr("กุมภาพันธ์"), tr("มีนาคม"), tr("เมษายน"), tr("พฤษภาคม"), tr("มิถุนายน"), tr("กรกฎาคม"), tr("สิงหาคม"), tr("กันยายน"), tr("ตุลาคม"), tr("พฤศจิกายน"), tr("ธันวาคม")];
const COLORS = ["#1677ff", "#389e0d", "#c41d7f", "#d48806", "#08979c", "#531dab", "#d4380d"];
const APPT_STATUS: Record<string, [string, string]> = { approved: [tr("นัดแล้ว"), "blue"], done: [tr("มาตามนัด"), "green"], no_show: [tr("ไม่มา"), "orange"], cancelled: [tr("ยกเลิก"), "default"] };
const hm = (v: any) => dayjs(v).format("HH:mm");
const ymd = (v: any) => dayjs(v).format("YYYY-MM-DD");

export default function Appointments() {
  const api = usePif();
  const { can, username, loaded } = usePerms("partner");
  const manage = can("partner.appointment.manage");
  const [month, setMonth] = useState<Dayjs>(dayjs().startOf("month"));
  const [hostId, setHostId] = useState<string | undefined>();
  const [showCancelled, setShowCancelled] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [open, setOpen] = useState<any>(null);
  const [winForm, setWinForm] = useState<any>(null);
  const [hostsOpen, setHostsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const gridStart = month.subtract((month.day() + 6) % 7, "day");
  const gridEnd = month.endOf("month").add((7 - month.endOf("month").day()) % 7, "day");
  const from = gridStart.format("YYYY-MM-DD"), to = gridEnd.format("YYYY-MM-DD");
  const hosts = useLoad<any[]>(() => (api.ready ? api.partner.get("/appt/hosts") : null), [api]);
  const cal = useLoad<any>(() => (api.ready ? api.partner.get(`/appt/calendar?from=${from}&to=${to}${hostId ? `&hostId=${hostId}` : ""}${showCancelled ? "&cancelled=1" : ""}`) : null), [api, from, to, hostId, showCancelled]);
  const reload = () => { cal.reload(); hosts.reload(); };

  const hostList: any[] = hosts.data || [];
  const hostName = (id: string) => hostList.find((h) => h.id === id)?.displayName || "-";
  const color = (id: string) => COLORS[Math.max(0, hostList.findIndex((h) => h.id === id)) % COLORS.length];
  const mine = (id: string) => manage || hostList.find((h) => h.id === id)?.username === username;
  const myHosts = hostList.filter((h) => h.active && mine(h.id));

  const appts: any[] = cal.data?.appointments || [];
  const windows: any[] = cal.data?.windows || [];
  const byDate = useMemo(() => {
    const m = new Map<string, { a: any[]; w: any[] }>();
    const get = (d: string) => m.get(d) || m.set(d, { a: [], w: [] }).get(d)!;
    for (const x of appts) get(ymd(x.startAt)).a.push(x);
    for (const w of windows) get(ymd(w.startAt)).w.push(w);
    return m;
  }, [appts, windows]);
  const notices = appts.filter((x) => x.staffNotice && mine(x.hostId));

  const weeks: string[][] = [];
  for (let d = gridStart; !d.isAfter(gridEnd); d = d.add(1, "day")) {
    if (!weeks.length || weeks[weeks.length - 1].length === 7) weeks.push([]);
    weeks[weeks.length - 1].push(d.format("YYYY-MM-DD"));
  }
  const mStart = month.format("YYYY-MM-DD"), mEnd = month.endOf("month").format("YYYY-MM-DD");
  const today = dayjs().format("YYYY-MM-DD");

  const seen = async (ids: string[]) => (await run(api.partner.post("/appt/seen", { ids }), tr("รับทราบแล้ว"))) && reload();
  const openAppt = async (x: any) => {
    const r = await run<any>(api.partner.get(`/appt/appointments/${x.id}`));
    if (r) setOpen(r);
  };

  const chip = (x: any) => {
    const c = color(x.hostId);
    const off = x.status === "cancelled";
    return (
      <Tooltip key={x.id} title={`${hm(x.startAt)}–${hm(x.endAt)} · ${x.supplierName} · ${x.topic} (${hostName(x.hostId)})`}>
        <div onClick={(e) => { e.stopPropagation(); openAppt(x); }} style={{ cursor: "pointer", fontSize: 12, lineHeight: "18px", padding: "0 4px", marginTop: 2, borderRadius: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: off ? "#999" : "#fff", background: off ? "#f5f5f5" : c, textDecoration: off ? "line-through" : undefined }}>
          {x.staffNotice && "● "}{hm(x.startAt)} {x.supplierName}
        </div>
      </Tooltip>
    );
  };

  const dayData = day ? byDate.get(day) || { a: [], w: [] } : { a: [], w: [] };
  return (
    <PageCard
      title={tr("ตารางนัดผู้แทน")}
      extra={
        <Space wrap>
          {!!myHosts.length && <Button type="primary" icon={<PlusOutlined />} onClick={() => setWinForm({ hostId: myHosts.length === 1 ? myHosts[0].id : hostId })}>{tr("ลงช่วงว่าง")}</Button>}
          {manage && <Button icon={<TeamOutlined />} onClick={() => setHostsOpen(true)}>{tr("ผู้รับนัด")}</Button>}
          {manage && <Button icon={<SettingOutlined />} onClick={() => setSettingsOpen(true)}>{tr("ตั้งค่า")}</Button>}
        </Space>
      }
    >
      {loaded && !hostList.length && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={manage ? tr("ยังไม่มีผู้รับนัด — กด 'ผู้รับนัด' เพื่อเพิ่ม (เช่น พี่แจ็ค) แล้วลงช่วงว่างให้ผู้แทนจอง") : tr("ยังไม่มีผู้รับนัด — ให้ผู้มีสิทธิ์จัดการตารางนัดเพิ่มก่อน")} />}
      {!!notices.length && (
        <Alert
          type="warning" showIcon style={{ marginBottom: 12 }}
          message={tr("รอรับทราบ {0} นัด (นัดใหม่ / ผู้แทนยกเลิก)", notices.length)}
          description={<Space direction="vertical" size={2}>{notices.slice(0, 8).map((x) => (
            <Typography.Link key={x.id} onClick={() => openAppt(x)}>{x.staffNotice === "booked" ? tr("นัดใหม่") : tr("ผู้แทนยกเลิก")} · {dayjs(x.startAt).format("DD/MM HH:mm")} · {x.supplierName} ({x.accountName}) · {hostName(x.hostId)}</Typography.Link>
          ))}</Space>}
          action={<Button size="small" icon={<CheckOutlined />} onClick={() => seen(notices.map((x) => x.id))}>{tr("รับทราบทั้งหมด")}</Button>}
        />
      )}
      <Space wrap style={{ marginBottom: 12 }}>
        <Button icon={<LeftOutlined />} onClick={() => setMonth(month.subtract(1, "month"))} />
        <Typography.Title level={4} style={{ margin: 0, minWidth: 170, textAlign: "center" }}>{tr(MONTH[month.month()])} {month.year() + 543}</Typography.Title>
        <Button icon={<RightOutlined />} onClick={() => setMonth(month.add(1, "month"))} />
        <Button onClick={() => setMonth(dayjs().startOf("month"))}>{tr("เดือนนี้")}</Button>
        <Select allowClear placeholder={tr("ผู้รับนัดทุกคน")} style={{ minWidth: 180 }} value={hostId} onChange={setHostId} options={hostList.map((h) => ({ value: h.id, label: <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: color(h.id), marginRight: 6 }} />{h.displayName}{h.active ? "" : ` (${tr("ปิด")})`}</span> }))} />
        <Space size={4}><Switch size="small" checked={showCancelled} onChange={setShowCancelled} /><span>{tr("แสดงนัดที่ยกเลิก")}</span></Space>
      </Space>
      <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: 720, border: "1px solid #f0f0f0", borderRadius: 8, overflow: "hidden", opacity: cal.loading ? 0.5 : 1 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", background: "#fafafa" }}>
            {WD.map((w, i) => <div key={w} style={{ padding: "6px 8px", fontWeight: 600, color: i === 6 ? "#cf1322" : undefined }}>{tr(w)}</div>)}
          </div>
          {weeks.map((wk) => (
            <div key={wk[0]} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
              {wk.map((d, i) => {
                const x = byDate.get(d);
                const free = (x?.w || []).reduce((s, w) => s + w.freeSlots, 0);
                return (
                  <div key={d} onClick={() => setDay(d)} style={{ minHeight: 110, padding: 4, cursor: "pointer", borderTop: "1px solid #f0f0f0", borderLeft: i ? "1px solid #f0f0f0" : undefined, background: i === 6 ? "#fafafa" : "#fff", opacity: d >= mStart && d <= mEnd ? 1 : 0.45 }}>
                    <Space size={4} style={{ width: "100%", justifyContent: "space-between" }}>
                      <span style={{ fontWeight: d === today ? 700 : 400, color: d === today ? "#fff" : i === 6 ? "#cf1322" : undefined, background: d === today ? "#1677ff" : undefined, borderRadius: 10, padding: "0 6px" }}>{dayjs(d).date()}</span>
                      {!!x?.w.length && <Typography.Text type="secondary" style={{ fontSize: 11 }}>{tr("ว่าง")} {free}</Typography.Text>}
                    </Space>
                    {(x?.a || []).slice(0, 4).map(chip)}
                    {(x?.a.length || 0) > 4 && <Typography.Link style={{ fontSize: 12 }}>+{x!.a.length - 4}</Typography.Link>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <Typography.Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 12 }}>{tr("กดวันที่ = ดูช่วงว่าง/นัดของวันนั้น · ● = รอรับทราบ · ผู้แทนจองช่องว่างได้เลย (อนุมัติอัตโนมัติ)")}</Typography.Text>

      <Drawer open={!!day} onClose={() => setDay(null)} width={560} title={day ? `${tr("วันที่")} ${dayjs(day).format("DD/MM/YYYY")}` : ""} extra={!!myHosts.length && day && day >= today && <Button size="small" icon={<PlusOutlined />} onClick={() => setWinForm({ hostId: myHosts.length === 1 ? myHosts[0].id : hostId, date: day })}>{tr("ลงช่วงว่าง")}</Button>}>
        <Typography.Title level={5}>{tr("ช่วงว่าง")}</Typography.Title>
        <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={dayData.w} locale={{ emptyText: tr("ไม่มีช่วงว่าง") }} columns={[
          { title: tr("ผู้รับนัด"), render: (_: any, w: any) => <Tag color={color(w.hostId)}>{hostName(w.hostId)}</Tag> },
          { title: tr("เวลา"), render: (_: any, w: any) => `${hm(w.startAt)}–${hm(w.endAt)} (${w.slotMinutes} ${tr("นาที")}/${tr("นัด")})` },
          { title: tr("สถานที่"), dataIndex: "location" },
          { title: tr("ว่าง/จอง"), render: (_: any, w: any) => `${w.freeSlots}/${w.booked}` },
          { render: (_: any, w: any) => mine(w.hostId) && <WindowCancel w={w} api={api} done={reload} /> },
        ]} />
        <Typography.Title level={5} style={{ marginTop: 16 }}>{tr("นัด")}</Typography.Title>
        <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={dayData.a} locale={{ emptyText: tr("ไม่มีนัด") }} onRow={(x) => ({ onClick: () => openAppt(x), style: { cursor: "pointer" } })} columns={[
          { title: tr("เวลา"), render: (_: any, x: any) => `${hm(x.startAt)}–${hm(x.endAt)}` },
          { title: tr("บริษัท / ผู้แทน"), render: (_: any, x: any) => <Space direction="vertical" size={0}><span>{x.supplierName}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{x.accountName} · {x.topic}</Typography.Text></Space> },
          { title: tr("ผู้รับนัด"), render: (_: any, x: any) => hostName(x.hostId) },
          { title: tr("สถานะ"), render: (_: any, x: any) => <Space size={2}><Tag color={APPT_STATUS[x.status]?.[1]}>{tr(APPT_STATUS[x.status]?.[0] || x.status)}</Tag>{x.staffNotice && <Tag color="gold">{tr("รอรับทราบ")}</Tag>}</Space> },
        ]} />
      </Drawer>

      {open && <ApptModal x={open} hosts={hostList} editable={mine(open.hostId)} canMoveTo={(id: string) => mine(id)} api={api} onClose={() => setOpen(null)} done={() => { setOpen(null); reload(); }} seen={seen} />}
      {winForm && <WindowForm init={winForm} hosts={myHosts} api={api} onClose={() => setWinForm(null)} done={() => { setWinForm(null); reload(); }} />}
      {hostsOpen && <HostsModal hosts={hostList} api={api} onClose={() => setHostsOpen(false)} done={reload} />}
      {settingsOpen && <SettingsModal api={api} onClose={() => setSettingsOpen(false)} />}
    </PageCard>
  );
}

function WindowCancel({ w, api, done }: { w: any; api: any; done: () => void }) {
  const go = (series: boolean) => Modal.confirm({
    title: series ? tr("ปิดช่วงนี้และสัปดาห์ถัดไปทั้งชุด?") : tr("ปิดช่วงว่างนี้?"),
    content: tr("ผู้แทนจะจองช่วงนี้ไม่ได้อีก · ถ้ามีนัดอยู่ต้องเลื่อน/ยกเลิกนัดก่อน"),
    okText: tr("ปิด"), cancelText: tr("ยกเลิก"), okButtonProps: { danger: true },
    onOk: async () => { if (!(await run(api.partner.post(`/appt/windows/${w.id}/cancel`, { series }), tr("ปิดแล้ว")))) throw new Error("x"); done(); },
  });
  return <Space size={0}><Button size="small" type="link" danger onClick={() => go(false)}>{tr("ปิด")}</Button>{w.seriesId && <Button size="small" type="link" danger onClick={() => go(true)}>{tr("ปิดทั้งชุด")}</Button>}</Space>;
}

function WindowForm({ init, hosts, api, onClose, done }: { init: any; hosts: any[]; api: any; onClose: () => void; done: () => void }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const hostId = Form.useWatch("hostId", form);
  const start = Form.useWatch("start", form), end = Form.useWatch("end", form), slot = Form.useWatch("slotMinutes", form);
  const count = start && end && slot ? Math.floor(end.diff(start, "minute") / slot) : 0;
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    const r = await run(api.partner.post("/appt/windows", { hostId: v.hostId, date: v.date.format("YYYY-MM-DD"), start: v.start.format("HH:mm"), end: v.end.format("HH:mm"), slotMinutes: v.slotMinutes, location: v.location, note: v.note, repeatWeeks: v.repeat ? v.repeatWeeks : 0 }), tr("ลงช่วงว่างแล้ว"));
    setBusy(false);
    if (r) done();
  };
  const h = hosts.find((x) => x.id === hostId);
  return (
    <Modal open title={tr("ลงช่วงว่างให้ผู้แทนจอง")} onCancel={onClose} onOk={save} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} confirmLoading={busy}>
      <Form form={form} layout="vertical" initialValues={{ hostId: init.hostId, date: init.date ? dayjs(init.date) : undefined, slotMinutes: 30, repeat: false, repeatWeeks: 4 }}>
        <Form.Item name="hostId" label={tr("ผู้รับนัด")} rules={[{ required: true }]}><Select options={hosts.map((x) => ({ value: x.id, label: x.displayName }))} /></Form.Item>
        <Form.Item name="date" label={tr("วันที่")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isBefore(dayjs(), "day")} style={{ width: "100%" }} /></Form.Item>
        <Space wrap>
          <Form.Item name="start" label={tr("ตั้งแต่")} rules={[{ required: true }]}><TimePicker format="HH:mm" minuteStep={5} /></Form.Item>
          <Form.Item name="end" label={tr("ถึง")} rules={[{ required: true }]}><TimePicker format="HH:mm" minuteStep={5} /></Form.Item>
          <Form.Item name="slotMinutes" label={tr("ความยาวต่อนัด (นาที)")} rules={[{ required: true }]}><InputNumber min={5} max={480} step={5} /></Form.Item>
        </Space>
        {count > 0 && <Typography.Text type="secondary" style={{ display: "block", marginTop: -12, marginBottom: 12 }}>{tr("= {0} ช่องให้จอง", count)}</Typography.Text>}
        <Form.Item name="location" label={tr("สถานที่")} extra={h?.defaultLocation ? `${tr("ไม่กรอก = ")}${h.defaultLocation}` : undefined} rules={[{ required: !h?.defaultLocation, message: tr("ใส่สถานที่ (เช่น หน้าร้าน / ออนไลน์)") }]}><Input maxLength={200} placeholder={tr("เช่น หน้าร้าน / ออนไลน์ (ลิงก์ส่งให้ภายหลัง)")} /></Form.Item>
        <Form.Item name="note" label={tr("หมายเหตุถึงผู้แทน")}><Input maxLength={500} /></Form.Item>
        <Space align="baseline">
          <Form.Item name="repeat" valuePropName="checked"><Switch /></Form.Item>
          <span>{tr("ทำซ้ำทุกสัปดาห์ อีก")}</span>
          <Form.Item name="repeatWeeks"><InputNumber min={1} max={26} /></Form.Item>
          <span>{tr("สัปดาห์")}</span>
        </Space>
      </Form>
    </Modal>
  );
}

function ApptModal({ x, hosts, editable, canMoveTo, api, onClose, done, seen }: any) {
  const [mode, setMode] = useState<"" | "move" | "cancel" | "result">("");
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const moveHost = Form.useWatch("hostId", form) || x.hostId;
  const moveDate = Form.useWatch("date", form);
  const free = useLoad<any[]>(() => (mode === "move" && moveDate ? api.partner.get(`/appt/free?hostId=${moveHost}&from=${moveDate.format("YYYY-MM-DD")}&to=${moveDate.format("YYYY-MM-DD")}`) : null), [mode, moveHost, moveDate?.valueOf()]);
  const minutes = Math.round(dayjs(x.endAt).diff(dayjs(x.startAt), "minute"));
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    const r =
      mode === "move" ? await run(api.partner.post(`/appt/appointments/${x.id}/reschedule`, { hostId: v.hostId, date: v.date.format("YYYY-MM-DD"), start: v.start.format("HH:mm"), minutes: v.minutes, location: v.location, reason: v.reason }), tr("เลื่อนนัดแล้ว — ผู้แทนจะเห็นที่หน้าแรก"))
      : mode === "cancel" ? await run(api.partner.post(`/appt/appointments/${x.id}/cancel`, { reason: v.reason }), tr("ยกเลิกนัดแล้ว — ผู้แทนจะเห็นที่หน้าแรก"))
      : await run(api.partner.post(`/appt/appointments/${x.id}/result`, { status: v.status, note: v.note }), tr("บันทึกแล้ว"));
    setBusy(false);
    if (r) done();
  };
  const past = dayjs(x.startAt).isBefore(dayjs());
  return (
    <Modal open width={620} onCancel={onClose} title={`${x.supplierName} · ${dayjs(x.startAt).format("DD/MM/YYYY HH:mm")}`} footer={mode ? [<Button key="b" onClick={() => setMode("")}>{tr("กลับ")}</Button>, <Button key="s" type="primary" danger={mode === "cancel"} loading={busy} onClick={submit}>{tr("บันทึก")}</Button>] : null}>
      {!mode && (
        <>
          <Descriptions size="small" column={1} bordered items={[
            { key: "t", label: tr("เวลา"), children: `${dayjs(x.startAt).format("DD/MM/YYYY")} ${hm(x.startAt)}–${hm(x.endAt)}${x.rescheduleCount ? ` (${tr("เลื่อนแล้ว {0} ครั้ง", x.rescheduleCount)})` : ""}` },
            { key: "h", label: tr("ผู้รับนัด"), children: x.host?.displayName },
            { key: "l", label: tr("สถานที่"), children: x.location },
            { key: "s", label: tr("บริษัท / แผนก"), children: `${x.supplierName} / ${x.departmentName}` },
            { key: "a", label: tr("ผู้แทน"), children: x.accountName },
            { key: "p", label: tr("เรื่อง"), children: x.topic },
            ...(x.note ? [{ key: "n", label: tr("รายละเอียด"), children: <span style={{ whiteSpace: "pre-wrap" }}>{x.note}</span> }] : []),
            { key: "st", label: tr("สถานะ"), children: <Space wrap><Tag color={APPT_STATUS[x.status]?.[1]}>{tr(APPT_STATUS[x.status]?.[0] || x.status)}</Tag>{x.cancelReason && <span>{x.cancelledBy?.startsWith("rep:") ? tr("ผู้แทนยกเลิก") : `${tr("ยกเลิกโดย")} ${x.cancelledBy}`} — {x.cancelReason}</span>}{x.repNotice && <Tag color="purple">{tr("ผู้แทนยังไม่เปิดดูการเปลี่ยนแปลง")}</Tag>}</Space> },
            ...(x.resultNote ? [{ key: "r", label: tr("บันทึกผล"), children: x.resultNote }] : []),
          ]} />
          {!!x.history?.length && <Timeline style={{ marginTop: 16 }} items={x.history.map((h: any) => ({ children: <>{dateTime(h.at)} · {h.action} · {String(h.actor).replace(/^rep:/, `${tr("ผู้แทน")} `)}{h.detail?.reason ? ` — ${h.detail.reason}` : ""}{h.detail?.from && h.detail?.to ? ` (${h.detail.from} → ${h.detail.to})` : ""}</> }))} />}
          {editable && (
            <Space wrap style={{ marginTop: 8 }}>
              {x.staffNotice && <Button icon={<CheckOutlined />} onClick={async () => { await seen([x.id]); onClose(); }}>{tr("รับทราบ")}</Button>}
              {x.status === "approved" && <Button type="primary" onClick={() => { form.setFieldsValue({ hostId: x.hostId, date: dayjs(x.startAt), start: dayjs(x.startAt), minutes }); setMode("move"); }}>{tr("เลื่อนนัด")}</Button>}
              {x.status === "approved" && <Button danger onClick={() => { form.resetFields(); setMode("cancel"); }}>{tr("ยกเลิกนัด")}</Button>}
              {x.status !== "cancelled" && past && <Button onClick={() => { form.setFieldsValue({ status: x.status === "no_show" ? "no_show" : "done", note: x.resultNote }); setMode("result"); }}>{tr("บันทึกผลนัด")}</Button>}
            </Space>
          )}
        </>
      )}
      {mode === "move" && (
        <Form form={form} layout="vertical">
          <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ร้านเลื่อนได้เลย ผู้แทนไม่ต้องกดรับ — ผู้แทนจะเห็นแจ้งเตือนที่หน้าแรกของเขา")} />
          <Form.Item name="hostId" label={tr("ผู้รับนัด")}><Select options={hosts.filter((h: any) => h.active && canMoveTo(h.id)).map((h: any) => ({ value: h.id, label: h.displayName }))} /></Form.Item>
          <Space wrap>
            <Form.Item name="date" label={tr("วันที่")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isBefore(dayjs(), "day")} /></Form.Item>
            <Form.Item name="start" label={tr("เวลา")} rules={[{ required: true }]}><TimePicker format="HH:mm" minuteStep={5} /></Form.Item>
            <Form.Item name="minutes" label={tr("ความยาว (นาที)")} rules={[{ required: true }]}><InputNumber min={5} max={480} step={5} /></Form.Item>
          </Space>
          {!!free.data?.length && (
            <div style={{ marginTop: -8, marginBottom: 12 }}>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ช่องว่างของวันนั้น (กดเพื่อเลือก):")} </Typography.Text>
              <Space wrap size={4}>{free.data.map((s: any) => <Tag key={s.startAt} style={{ cursor: "pointer" }} color="blue" onClick={() => form.setFieldsValue({ start: dayjs(s.startAt), minutes: dayjs(s.endAt).diff(dayjs(s.startAt), "minute"), location: s.location })}>{hm(s.startAt)}</Tag>)}</Space>
            </div>
          )}
          <Form.Item name="location" label={tr("สถานที่ (ไม่กรอก = ตามช่วงว่าง/ที่เดิม)")}><Input maxLength={200} /></Form.Item>
          <Form.Item name="reason" label={tr("เหตุผล (ผู้แทนเห็น)")}><Input maxLength={500} /></Form.Item>
        </Form>
      )}
      {mode === "cancel" && (
        <Form form={form} layout="vertical">
          <Form.Item name="reason" label={tr("เหตุผลที่ยกเลิก (ผู้แทนเห็น)")} rules={[{ required: true, message: tr("ใส่เหตุผล") }]}><Input.TextArea rows={2} maxLength={500} autoFocus /></Form.Item>
        </Form>
      )}
      {mode === "result" && (
        <Form form={form} layout="vertical">
          <Form.Item name="status" label={tr("ผลนัด")}><Radio.Group options={[{ value: "done", label: tr("มาตามนัด") }, { value: "no_show", label: tr("ไม่มา") }]} /></Form.Item>
          <Form.Item name="note" label={tr("บันทึก (ผู้แทนไม่เห็น)")}><Input.TextArea rows={3} maxLength={1000} /></Form.Item>
        </Form>
      )}
    </Modal>
  );
}

function HostsModal({ hosts, api, onClose, done }: { hosts: any[]; api: any; onClose: () => void; done: () => void }) {
  const [edit, setEdit] = useState<any>(null);
  const [form] = Form.useForm();
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r = await run(edit === "new" ? api.partner.post("/appt/hosts", v) : api.partner.patch(`/appt/hosts/${edit.id}`, v), tr("บันทึกแล้ว"));
    if (r) { setEdit(null); done(); }
  };
  const toggle = async (h: any) => (await run(api.partner.patch(`/appt/hosts/${h.id}`, { active: !h.active }), tr("บันทึกแล้ว"))) && done();
  return (
    <Modal open width={720} title={tr("ผู้รับนัด")} onCancel={onClose} footer={null}>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ใส่ชื่อผู้ใช้ (ที่ใช้ล็อกอินระบบนี้) = คนนั้นลงช่วงว่าง/เลื่อน/ยกเลิกนัดของตัวเองได้ (ต้องมีสิทธิ์ดูตารางนัด)")} />
      <Button icon={<PlusOutlined />} style={{ marginBottom: 8 }} onClick={() => { form.resetFields(); setEdit("new"); }}>{tr("เพิ่มผู้รับนัด")}</Button>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={hosts} columns={[
        { title: tr("ชื่อ"), dataIndex: "displayName" },
        { title: tr("ชื่อผู้ใช้"), dataIndex: "username", render: (v: string) => v || "-" },
        { title: tr("สถานที่ตั้งต้น"), dataIndex: "defaultLocation", render: (v: string) => v || "-" },
        { title: tr("สถานะ"), render: (_: any, h: any) => <Switch size="small" checked={h.active} onChange={() => toggle(h)} /> },
        { render: (_: any, h: any) => <Button size="small" type="link" onClick={() => { form.setFieldsValue(h); setEdit(h); }}>{tr("แก้")}</Button> },
      ]} />
      <Modal open={!!edit} title={edit === "new" ? tr("เพิ่มผู้รับนัด") : tr("แก้ผู้รับนัด")} onCancel={() => setEdit(null)} onOk={save} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")}>
        <Form form={form} layout="vertical">
          <Form.Item name="displayName" label={tr("ชื่อที่ผู้แทนเห็น")} rules={[{ required: true }]}><Input maxLength={120} placeholder={tr("เช่น พี่แจ็ค (เจ้าของร้าน)")} /></Form.Item>
          <Form.Item name="username" label={tr("ชื่อผู้ใช้ในระบบ (ไม่บังคับ)")}><Input maxLength={100} /></Form.Item>
          <Form.Item name="defaultLocation" label={tr("สถานที่ตั้งต้น")}><Input maxLength={200} placeholder={tr("เช่น หน้าร้าน")} /></Form.Item>
          <Form.Item name="note" label={tr("หมายเหตุถึงผู้แทน (เช่น นัดเรื่องอะไรได้บ้าง)")}><Input maxLength={500} /></Form.Item>
        </Form>
      </Modal>
    </Modal>
  );
}

function SettingsModal({ api, onClose }: { api: any; onClose: () => void }) {
  const [form] = Form.useForm();
  const s = useLoad<any>(() => api.partner.get("/appt/settings"), []);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (v && (await run(api.partner.put("/appt/settings", v), tr("บันทึกแล้ว")))) onClose();
  };
  return (
    <Modal open title={tr("ตั้งค่าตารางนัด")} onCancel={onClose} onOk={save} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")}>
      {s.data && (
        <Form form={form} layout="vertical" initialValues={s.data}>
          <Form.Item name="maxAdvanceDays" label={tr("ผู้แทนจองล่วงหน้าได้ไม่เกิน (วัน)")}><InputNumber min={1} max={365} /></Form.Item>
          <Form.Item name="minLeadHours" label={tr("ต้องจองก่อนเวลานัดอย่างน้อย (ชั่วโมง)")}><InputNumber min={0} max={168} /></Form.Item>
        </Form>
      )}
    </Modal>
  );
}
