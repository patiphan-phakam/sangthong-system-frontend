"use client";
// อนุมัติ: ใบลา (H-07 — คิวของฉัน / ผู้จัดการการลาเห็นทุกใบ + ลาแทน + ยกเลิกใบอนุมัติแล้ว), มือถือที่ใช้ลงเวลา (hr.device.approve — 1 คน 1 เครื่อง),
// คำขอแก้เวลา (hr.correction.approve — H-03), ใบเตือน (hr.warning — H-18)
import { tr } from "@/app/lib/pif/i18n";
import { Button, DatePicker, Form, Input, Modal, Segmented, Select, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { hhmm, KIND_LABEL } from "@/app/lib/pif/hr-ui";
import { LeaveApprovals, LeaveForm, LeaveTable } from "@/app/lib/pif/leave-ui";

const ST: Record<string, [string, string]> = { pending: [tr("รอ"), "gold"], active: [tr("ใช้อยู่"), "green"], approved: [tr("อนุมัติ"), "green"], rejected: [tr("ไม่อนุมัติ"), "red"], revoked: [tr("ยกเลิก"), "default"], cancelled: [tr("ผู้ขอยกเลิก"), "default"] };
const tag = (s: string) => <Tag color={ST[s]?.[1]}>{tr(ST[s]?.[0] || s)}</Tag>;

// ถามเหตุผล (บังคับ) แล้วคืนข้อความ — กดยกเลิก = null
const askReason = (title: string) =>
  new Promise<string | null>((ok) => {
    let v = "";
    Modal.confirm({
      title,
      content: <Input.TextArea rows={2} maxLength={300} onChange={(e) => (v = e.target.value)} placeholder={tr("เหตุผล (จำเป็น)")} />,
      onOk: () => (v.trim() ? ok(v.trim()) : Promise.reject(Modal.error({ title: tr("ต้องใส่เหตุผล") }))),
      onCancel: () => ok(null),
    });
  });

export default function HrRequests() {
  const { can } = usePerms("hr");
  return (
    <PageCard title={tr("อนุมัติ / ใบลา / ใบเตือน")}>
      <Tabs items={[
        { key: "l", label: tr("ใบลารออนุมัติ"), children: <LeaveApprovals /> },
        ...(can("hr.leave.manage", "hr.attendance.view") ? [{ key: "la", label: tr("ใบลาทั้งหมด"), children: <AllLeaves canManage={can("hr.leave.manage")} /> }] : []),
        ...(can("hr.correction.approve") ? [{ key: "c", label: tr("คำขอแก้เวลา"), children: <Corrections /> }] : []),
        ...(can("hr.device.approve") ? [{ key: "d", label: tr("มือถือลงเวลา"), children: <Devices /> }] : []),
        ...(can("hr.warning") ? [{ key: "w", label: tr("ใบเตือน"), children: <Warnings /> }] : []),
      ]} />
    </PageCard>
  );
}

function Corrections() {
  const api = usePif();
  const [status, setStatus] = useState("pending");
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get(`/corrections?status=${status}`) : null), [api, status]);
  const approve = async (id: string) => (await run(api.hr.post(`/corrections/${id}/approve`, {}), tr("อนุมัติแล้ว"))) && l.reload();
  const reject = async (id: string) => {
    const note = await askReason(tr("ไม่อนุมัติคำขอแก้เวลา"));
    if (note && (await run(api.hr.post(`/corrections/${id}/reject`, { note }), tr("บันทึกแล้ว")))) l.reload();
  };
  return (
    <>
      <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "pending", label: tr("รออนุมัติ") }, { value: "all", label: tr("ทั้งหมด") }]} style={{ marginBottom: 12 }} />
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} columns={[
        { title: tr("พนักงาน"), render: (_, c: any) => c.employee.nickname || c.employee.displayName },
        { title: tr("ขอให้ลง"), render: (_, c: any) => <Typography.Text strong>{dayjs(c.workDate).format("DD/MM/YY")} · {tr(KIND_LABEL[c.kind])} {hhmm(c.requestedAt)}</Typography.Text> },
        { title: tr("เหตุผล"), dataIndex: "reason" },
        { title: tr("ส่งเมื่อ"), dataIndex: "createdAt", render: dateTime },
        { title: tr("สถานะ"), render: (_, c: any) => <Space direction="vertical" size={0}>{tag(c.status)}{c.decidedBy && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{c.decidedBy}{c.decisionNote ? `: ${c.decisionNote}` : ""}</Typography.Text>}</Space> },
        { render: (_, c: any) => c.status === "pending" && <Space><Button type="primary" size="small" onClick={() => approve(c.id)}>{tr("อนุมัติ")}</Button><Button danger size="small" onClick={() => reject(c.id)}>{tr("ไม่อนุมัติ")}</Button></Space> },
      ]} />
    </>
  );
}

function Devices() {
  const api = usePif();
  const [status, setStatus] = useState("pending");
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get(`/devices?status=${status}`) : null), [api, status]);
  const approve = async (id: string) => (await run(api.hr.post(`/devices/${id}/approve`), tr("อนุมัติแล้ว — เครื่องเดิมของคนนี้ถูกยกเลิก"))) && l.reload();
  const reject = async (d: any) => {
    const reason = await askReason(tr(d.status === "active" ? tr("ยกเลิกมือถือเครื่องนี้") : tr("ไม่อนุมัติมือถือเครื่องนี้")));
    if (reason && (await run(api.hr.post(`/devices/${d.id}/reject`, { reason }), tr("บันทึกแล้ว")))) l.reload();
  };
  return (
    <>
      <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "pending", label: tr("รออนุมัติ") }, { value: "active", label: tr("ใช้อยู่") }, { value: "all", label: tr("ทั้งหมด") }]} style={{ marginBottom: 12 }} />
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} columns={[
        { title: tr("พนักงาน"), render: (_, d: any) => d.employee.nickname || d.employee.displayName },
        { title: tr("เครื่อง"), dataIndex: "label", render: (v) => <Typography.Text type="secondary" style={{ fontSize: 12 }}>{v}</Typography.Text> },
        { title: tr("ขอเมื่อ"), dataIndex: "requestedAt", render: dateTime },
        { title: tr("สถานะ"), render: (_, d: any) => <Space direction="vertical" size={0}>{tag(d.status)}{d.decidedBy && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{d.decidedBy}{d.reason ? `: ${d.reason}` : ""}</Typography.Text>}</Space> },
        { render: (_, d: any) => <Space>{d.status === "pending" && <Button type="primary" size="small" onClick={() => approve(d.id)}>{tr("อนุมัติ")}</Button>}{["pending", "active"].includes(d.status) && <Button danger size="small" onClick={() => reject(d)}>{tr(d.status === "active" ? tr("ยกเลิกเครื่อง") : tr("ไม่อนุมัติ"))}</Button>}</Space> },
      ]} />
    </>
  );
}

// ใบลาทุกคนตามช่วงวันที่ (ปฏิทินว่าใครลาวันไหน) · ผู้จัดการการลา: ยื่นลาแทน / ยกเลิกใบที่อนุมัติแล้ว
function AllLeaves({ canManage }: { canManage: boolean }) {
  const api = usePif();
  const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf("month"), dayjs().endOf("month")]);
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get(`/leaves?scope=all&status=${status}&from=${range[0].format("YYYY-MM-DD")}&to=${range[1].format("YYYY-MM-DD")}`) : null), [api, range, status]);
  const emps = useLoad<any[]>(() => (api.ready && canManage ? api.hr.get("/employees?status=active") : null), [api, canManage]);
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <DatePicker.RangePicker value={range} format="DD/MM/YYYY" allowClear={false} onChange={(v) => v && v[0] && v[1] && setRange([v[0], v[1]])} />
        <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "all", label: tr("ทั้งหมด") }, { value: "pending", label: tr("รออนุมัติ") }, { value: "approved", label: tr("อนุมัติ") }, { value: "cancelled", label: tr("ยกเลิก") }, { value: "rejected", label: tr("ไม่อนุมัติ") }]} />
        {canManage && <Button onClick={() => setOpen(true)}>{tr("ยื่นลาแทนพนักงาน")}</Button>}
      </Space>
      <LeaveTable rows={l.data || []} loading={l.loading} mode="all" canManage={canManage} onChanged={l.reload} />
      {canManage && <LeaveForm open={open} onClose={() => setOpen(false)} onDone={l.reload} employees={emps.data || []} />}
    </>
  );
}

const WARN: Record<string, string> = { verbal: tr("ตักเตือนด้วยวาจา"), written: tr("หนังสือเตือน"), final: tr("เตือนครั้งสุดท้าย") };

// ใบเตือน (H-18): ออก / ยกเลิกพร้อมเหตุผล — แก้ไม่ได้ (ใช้หักโบนัสช่วงที่ 3)
function Warnings() {
  const api = usePif();
  const [year, setYear] = useState(dayjs().year());
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get(`/warnings?year=${year}`) : null), [api, year]);
  const emps = useLoad<any[]>(() => (api.ready ? api.hr.get("/employees?status=active") : null), [api]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const create = async () => {
    const v = await form.validateFields();
    if (await run(api.hr.post("/warnings", { ...v, date: v.date.format("YYYY-MM-DD") }), tr("ออกใบเตือนแล้ว"))) { setOpen(false); l.reload(); }
  };
  const voidIt = async (id: string) => {
    const reason = await askReason(tr("ยกเลิกใบเตือน"));
    if (reason && (await run(api.hr.post(`/warnings/${id}/void`, { reason }), tr("ยกเลิกแล้ว")))) l.reload();
  };
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select value={year} onChange={setYear} options={[0, 1, 2].map((k) => ({ value: dayjs().year() - k, label: String(dayjs().year() - k) }))} />
        <Button type="primary" onClick={() => setOpen(true)}>{tr("ออกใบเตือน")}</Button>
      </Space>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} columns={[
        { title: tr("วันที่"), dataIndex: "date", render: (d: string) => dayjs(d).format("DD/MM/YYYY") },
        { title: tr("พนักงาน"), render: (_, w: any) => w.employee.nickname || w.employee.displayName },
        { title: tr("ระดับ"), dataIndex: "level", render: (v: string) => tr(WARN[v] || v) },
        { title: tr("เรื่อง"), dataIndex: "subject" },
        { title: tr("รายละเอียด"), dataIndex: "detail" },
        { title: tr("ออกโดย"), dataIndex: "issuedBy" },
        { render: (_, w: any) => (w.voidedAt ? <Tag>{tr("ยกเลิกแล้ว")} ({w.voidedBy}): {w.voidReason}</Tag> : <Button size="small" danger onClick={() => voidIt(w.id)}>{tr("ยกเลิก")}</Button>) },
      ]} />
      <Modal open={open} title={tr("ออกใบเตือน")} onCancel={() => setOpen(false)} onOk={create} destroyOnClose>
        <Form form={form} layout="vertical" preserve={false} initialValues={{ date: dayjs(), level: "verbal" }}>
          <Form.Item name="employeeId" label={tr("พนักงาน")} rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={(emps.data || []).map((e) => ({ value: e.id, label: `${e.displayName}${e.nickname ? ` (${e.nickname})` : ""}` }))} /></Form.Item>
          <Space wrap>
            <Form.Item name="date" label={tr("วันที่")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
            <Form.Item name="level" label={tr("ระดับ")}><Select style={{ width: 180 }} options={Object.entries(WARN).map(([value, label]) => ({ value, label: tr(label) }))} /></Form.Item>
          </Space>
          <Form.Item name="subject" label={tr("เรื่อง")} rules={[{ required: true, whitespace: true }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="detail" label={tr("รายละเอียด")}><Input.TextArea rows={3} maxLength={2000} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
