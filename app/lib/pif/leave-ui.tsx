"use client";
// ส่วนที่ใช้ร่วมกันของหน้าการลา (service hr — /svc/hr): ฟอร์มยื่นใบลา, ตารางใบลา, คิวอนุมัติ, ยอดวันลา
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, DatePicker, Form, Input, Modal, Radio, Select, Space, Table, Tag, TimePicker, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";

export const LEAVE_STATUS: Record<string, [string, string]> = { pending: [tr("รออนุมัติ"), "gold"], approved: [tr("อนุมัติ"), "green"], rejected: [tr("ไม่อนุมัติ"), "red"], cancelled: [tr("ยกเลิก"), "default"] };
export const leaveTag = (s: string) => <Tag color={LEAVE_STATUS[s]?.[1]}>{tr(LEAVE_STATUS[s]?.[0] || s)}</Tag>;
const ACTION: Record<string, string> = { submit: tr("ยื่น"), approve: tr("อนุมัติ"), reject: tr("ไม่อนุมัติ"), cancel: tr("ยกเลิก") };
export const UNIT: Record<string, string> = { full: tr("เต็มวัน"), half: tr("ครึ่งวัน"), hour: tr("รายชั่วโมง") };
export const fmtDays = (n: number | null | undefined) => (n === null || n === undefined ? "-" : Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, ""));

// ถามข้อความ (บังคับหรือไม่ก็ได้) — กดยกเลิก = null
export const askText = (title: string, required: boolean) =>
  new Promise<string | null>((ok) => {
    let v = "";
    Modal.confirm({
      title,
      content: <Input.TextArea rows={2} maxLength={500} onChange={(e) => (v = e.target.value)} placeholder={tr(required ? tr("เหตุผล (จำเป็น)") : tr("หมายเหตุ (ถ้ามี)"))} />,
      onOk: () => (required && !v.trim() ? Promise.reject(Modal.error({ title: tr("ต้องใส่เหตุผล") })) : ok(v.trim())),
      onCancel: () => ok(null),
    });
  });

const when = (r: any) =>
  `${dayjs(r.startDate).format("DD/MM/YY")}${r.unit === "full" && r.endDate !== r.startDate ? ` – ${dayjs(r.endDate).format("DD/MM/YY")}` : ""}${r.unit === "half" ? ` (${tr(r.halfPart === "am" ? tr("ครึ่งเช้า") : tr("ครึ่งบ่าย"))})` : r.unit === "hour" ? ` ${r.startTime}–${r.endTime}` : ""}`;

// ยื่นใบลา (ตัวเอง หรือ HR ลาแทน — ส่ง employees มา)
export function LeaveForm({ open, onClose, onDone, employees }: { open: boolean; onClose: () => void; onDone: () => void; employees?: any[] }) {
  const api = usePif();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const types = useLoad<any[]>(() => (api.ready && open ? api.hr.get("/leave-types") : null), [api, open]);
  const typeId = Form.useWatch("leaveTypeId", form);
  const unit = Form.useWatch("unit", form);
  const type = (types.data || []).find((t) => t.id === typeId);
  useEffect(() => {
    if (type && !type.units.includes(form.getFieldValue("unit"))) form.setFieldValue("unit", type.units[0]);
  }, [type, form]);
  const submit = async () => {
    const v = await form.validateFields();
    const body: any = { leaveTypeId: v.leaveTypeId, unit: v.unit, reason: v.reason, employeeId: v.employeeId };
    if (v.unit === "full") Object.assign(body, { startDate: v.range[0].format("YYYY-MM-DD"), endDate: v.range[1].format("YYYY-MM-DD") });
    else body.startDate = v.date.format("YYYY-MM-DD");
    if (v.unit === "half") body.halfPart = v.halfPart;
    if (v.unit === "hour") Object.assign(body, { startTime: v.time[0].format("HH:mm"), endTime: v.time[1].format("HH:mm") });
    setBusy(true);
    const r = await run<any>(api.hr.post("/leaves", body));
    setBusy(false);
    if (r) {
      Modal.success({ title: tr("ยื่นใบลาแล้ว"), content: `${fmtDays(r.days)} ${tr("วัน")} · ${tr("รออนุมัติจาก")} ${r.approver || tr("ผู้จัดการการลา (HR)")}` });
      onDone();
      onClose();
    }
  };
  return (
    <Modal open={open} title={tr(employees ? tr("ยื่นใบลาแทนพนักงาน") : tr("ขอลา"))} onCancel={onClose} onOk={submit} okText={tr("ยื่นใบลา")} confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical" preserve={false} initialValues={{ unit: "full", halfPart: "am" }}>
        {employees && (
          <Form.Item name="employeeId" label={tr("พนักงาน")} rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={employees.map((e) => ({ value: e.id, label: `${e.displayName}${e.nickname ? ` (${e.nickname})` : ""}` }))} />
          </Form.Item>
        )}
        <Form.Item name="leaveTypeId" label={tr("ประเภทการลา")} rules={[{ required: true, message: tr("เลือกประเภท") }]}>
          <Select options={(types.data || []).map((t) => ({ value: t.id, label: t.name }))} />
        </Form.Item>
        <Form.Item name="unit" label={tr("ลาแบบ")}>
          <Radio.Group optionType="button" options={(type?.units || ["full", "half", "hour"]).map((u: string) => ({ value: u, label: tr(UNIT[u]) }))} />
        </Form.Item>
        {unit === "full" ? (
          <Form.Item name="range" label={tr("วันที่")} rules={[{ required: true, message: tr("เลือกวันที่") }]}>
            <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
          </Form.Item>
        ) : (
          <Space wrap>
            <Form.Item name="date" label={tr("วันที่")} rules={[{ required: true, message: tr("เลือกวันที่") }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
            {unit === "half" && <Form.Item name="halfPart" label={tr("ช่วง")}><Radio.Group optionType="button" options={[{ value: "am", label: tr("ครึ่งเช้า") }, { value: "pm", label: tr("ครึ่งบ่าย") }]} /></Form.Item>}
            {unit === "hour" && <Form.Item name="time" label={tr("เวลา")} rules={[{ required: true, message: tr("เลือกเวลา") }]}><TimePicker.RangePicker format="HH:mm" minuteStep={5} /></Form.Item>}
          </Space>
        )}
        <Form.Item name="reason" label={tr("เหตุผล")} rules={[{ required: true, whitespace: true, message: tr("ใส่เหตุผล") }]}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        {type && (type.advanceDays > 0 || type.requireYears > 0) && (
          <Alert type="info" showIcon message={[type.advanceDays > 0 ? `${tr("ต้องขอล่วงหน้า")} ${type.advanceDays} ${tr("วัน")}` : "", type.requireYears > 0 ? `${tr("ใช้ได้เมื่อทำงานครบ")} ${type.requireYears} ${tr("ปี")}` : ""].filter(Boolean).join(" · ")} />
        )}
      </Form>
    </Modal>
  );
}

// ตารางใบลา — mode: mine (ของฉัน: ยกเลิกใบที่รอได้) | approve (คิวอนุมัติ) | all (HR: ยกเลิกใบอนุมัติแล้วได้)
export function LeaveTable({ rows, loading, mode, onChanged, canManage }: { rows: any[]; loading?: boolean; mode: "mine" | "approve" | "all"; onChanged: () => void; canManage?: boolean }) {
  const api = usePif();
  const act = async (r: any, kind: "approve" | "reject" | "cancel") => {
    const required = kind === "reject" || (kind === "cancel" && r.status === "approved");
    const note = await askText(tr(kind === "approve" ? tr("อนุมัติใบลา") : kind === "reject" ? tr("ไม่อนุมัติใบลา") : tr("ยกเลิกใบลา")), required);
    if (note === null) return;
    if (await run(api.hr.post(`/leaves/${r.id}/${kind}`, { note: note || undefined }), tr("บันทึกแล้ว"))) onChanged();
  };
  return (
    <Table
      size="small"
      rowKey="id"
      loading={loading}
      dataSource={rows}
      pagination={{ pageSize: 30 }}
      expandable={{
        expandedRowRender: (r: any) => (
          <Space direction="vertical" size={0}>
            {r.actions.map((x: any) => (
              <Typography.Text key={x.id} type="secondary" style={{ fontSize: 12 }}>
                {dateTime(x.at)} · {tr(ACTION[x.action])} {tr("โดย")} {x.actor}{x.step > 0 ? ` (${tr("ขั้น")} ${x.step + 1})` : ""}{x.note ? `: ${x.note}` : ""}
              </Typography.Text>
            ))}
          </Space>
        ),
      }}
      columns={[
        ...(mode !== "mine" ? [{ title: tr("พนักงาน"), render: (_: any, r: any) => <Space direction="vertical" size={0}><span>{r.employee.nickname || r.employee.displayName}</span><Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.employee.department?.name || ""}</Typography.Text></Space> }] : []),
        { title: tr("ประเภท"), render: (_: any, r: any) => <span>{r.leaveType.name}{!r.leaveType.paid && <Tag style={{ marginLeft: 4 }}>{tr("ไม่รับค่าจ้าง")}</Tag>}</span> },
        { title: tr("วันที่"), render: (_: any, r: any) => <Typography.Text strong>{when(r)}</Typography.Text> },
        { title: tr("วัน"), dataIndex: "days", render: fmtDays },
        { title: tr("เหตุผล"), dataIndex: "reason" },
        { title: tr("สถานะ"), render: (_: any, r: any) => <Space direction="vertical" size={0}>{leaveTag(r.status)}{r.status === "pending" && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("รอ")} {r.currentApprover || tr("ผู้จัดการการลา")}</Typography.Text>}{r.requestedBy !== r.employee?.username && mode !== "mine" && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ยื่นแทนโดย")} {r.requestedBy}</Typography.Text>}</Space> },
        {
          render: (_: any, r: any) => (
            <Space>
              {r.canDecide && mode !== "mine" && <Button type="primary" size="small" onClick={() => act(r, "approve")}>{tr("อนุมัติ")}</Button>}
              {r.canDecide && mode !== "mine" && <Button danger size="small" onClick={() => act(r, "reject")}>{tr("ไม่อนุมัติ")}</Button>}
              {((mode === "mine" && r.status === "pending") || (mode === "all" && canManage && ["pending", "approved"].includes(r.status))) && <Button size="small" onClick={() => act(r, "cancel")}>{tr("ยกเลิก")}</Button>}
            </Space>
          ),
        },
      ]}
    />
  );
}

// คิวใบลาที่รอฉันอนุมัติ (หัวหน้า/คนที่ตั้งในขั้นอนุมัติ — ผู้จัดการการลาเห็นทุกใบที่รอ)
export function LeaveApprovals({ hideEmpty }: { hideEmpty?: boolean }) {
  const api = usePif();
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get("/leaves?scope=approve") : null), [api]);
  if (hideEmpty && !l.data?.length) return null;
  return <LeaveTable rows={l.data || []} loading={l.loading} mode="approve" onChanged={l.reload} />;
}

// ยอดวันลาคงเหลือ
export function LeaveBalance({ data }: { data?: any }) {
  if (!data) return null;
  const notYet = (r: any) => !!r.eligibleFrom && (r.eligibleFrom === "unknown" || r.eligibleFrom > dayjs().format("YYYY-MM-DD"));
  return (
    <Table size="small" rowKey={(r: any) => r.leaveType.id} pagination={false} dataSource={data.rows} columns={[
      { title: tr("ประเภท"), render: (_: any, r: any) => (
        <span>
          {r.leaveType.name}
          {r.period?.basis === "anniversary" && <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }}>{tr("รอบ")} {dayjs(r.period.from).format("DD/MM/YYYY")}–{dayjs(r.period.to).format("DD/MM/YYYY")}</Typography.Text>}
          {r.leaveType.paidDaysPerYear !== null && r.leaveType.paidDaysPerYear !== undefined && <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }}>{tr("ได้ค่าจ้าง")} {fmtDays(r.leaveType.paidDaysPerYear)}</Typography.Text>}
        </span>
      ) },
      { title: tr("สิทธิ์"), render: (_: any, r: any) => (notYet(r) ? <Typography.Text type="secondary">{tr("ใช้ได้ตั้งแต่")} {r.eligibleFrom === "unknown" ? tr("(ยังไม่ได้ตั้งวันเริ่มงาน)") : dayjs(r.eligibleFrom).format("DD/MM/YYYY")}</Typography.Text> : r.allowance === null ? <Typography.Text type="secondary">{tr("ไม่จำกัด")}</Typography.Text> : <span>{fmtDays(r.allowance)}{r.source === "override" && <Tag style={{ marginLeft: 4 }}>{tr("ตั้งรายคน")}</Tag>}</span>) },
      { title: tr("ใช้แล้ว"), dataIndex: "used", render: fmtDays },
      { title: tr("รออนุมัติ"), dataIndex: "pending", render: (v: number) => (v ? fmtDays(v) : "") },
      { title: tr("คงเหลือ"), dataIndex: "remaining", render: (v: number | null, r: any) => (v === null || notYet(r) ? "" : <Typography.Text strong>{fmtDays(v)}</Typography.Text>) },
    ]} />
  );
}
