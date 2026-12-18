"use client";
// อนุมัติ: มือถือที่ใช้ลงเวลา (hr.device.approve — 1 คน 1 เครื่อง) และคำขอแก้เวลา (hr.correction.approve — H-03)
import { tr } from "@/app/lib/pif/i18n";
import { Button, Input, Modal, Segmented, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { hhmm, KIND_LABEL } from "@/app/lib/pif/hr-ui";

const ST: Record<string, [string, string]> = { pending: ["รอ", "gold"], active: ["ใช้อยู่", "green"], approved: ["อนุมัติ", "green"], rejected: ["ไม่อนุมัติ", "red"], revoked: ["ยกเลิก", "default"], cancelled: ["ผู้ขอยกเลิก", "default"] };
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
    <PageCard title={tr("อนุมัติมือถือ / คำขอแก้เวลา")}>
      <Tabs items={[
        ...(can("hr.correction.approve") ? [{ key: "c", label: tr("คำขอแก้เวลา"), children: <Corrections /> }] : []),
        ...(can("hr.device.approve") ? [{ key: "d", label: tr("มือถือลงเวลา"), children: <Devices /> }] : []),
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
      <Table size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} columns={[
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
    const reason = await askReason(tr(d.status === "active" ? "ยกเลิกมือถือเครื่องนี้" : "ไม่อนุมัติมือถือเครื่องนี้"));
    if (reason && (await run(api.hr.post(`/devices/${d.id}/reject`, { reason }), tr("บันทึกแล้ว")))) l.reload();
  };
  return (
    <>
      <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "pending", label: tr("รออนุมัติ") }, { value: "active", label: tr("ใช้อยู่") }, { value: "all", label: tr("ทั้งหมด") }]} style={{ marginBottom: 12 }} />
      <Table size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} columns={[
        { title: tr("พนักงาน"), render: (_, d: any) => d.employee.nickname || d.employee.displayName },
        { title: tr("เครื่อง"), dataIndex: "label", render: (v) => <Typography.Text type="secondary" style={{ fontSize: 12 }}>{v}</Typography.Text> },
        { title: tr("ขอเมื่อ"), dataIndex: "requestedAt", render: dateTime },
        { title: tr("สถานะ"), render: (_, d: any) => <Space direction="vertical" size={0}>{tag(d.status)}{d.decidedBy && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{d.decidedBy}{d.reason ? `: ${d.reason}` : ""}</Typography.Text>}</Space> },
        { render: (_, d: any) => <Space>{d.status === "pending" && <Button type="primary" size="small" onClick={() => approve(d.id)}>{tr("อนุมัติ")}</Button>}{["pending", "active"].includes(d.status) && <Button danger size="small" onClick={() => reject(d)}>{tr(d.status === "active" ? "ยกเลิกเครื่อง" : "ไม่อนุมัติ")}</Button>}</Space> },
      ]} />
    </>
  );
}
