"use client";
// ลา (ของฉัน) — ทุกคนเห็น: โบนัสของฉัน (ประมาณการ/ยอดจริง — H-16), ยอดวันลาคงเหลือ, ขอลา (เต็มวัน/ครึ่งวัน/รายชั่วโมง — H-06), ใบลาของฉัน, ใบเตือนของฉัน
// และคิว "รอฉันอนุมัติ" สำหรับหัวหน้า/คนที่ตั้งในขั้นอนุมัติ (H-07) — แสดงเมื่อมีใบรอ
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Select, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { LeaveBalance, LeaveForm, LeaveTable } from "@/app/lib/pif/leave-ui";
import { HolidayList } from "@/app/lib/pif/holiday-ui";
import { MyBonus } from "@/app/lib/pif/bonus-ui";

const WARN: Record<string, string> = { verbal: tr("ตักเตือนด้วยวาจา"), written: tr("หนังสือเตือน"), final: tr("เตือนครั้งสุดท้าย") };

export default function MyLeave() {
  const api = usePif();
  const year = dayjs().year();
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const bal = useLoad<any>(() => (api.ready ? api.hr.get(`/leave-balance?year=${year}`) : null), [api]);
  const isEmp = !!bal.data;
  const mine = useLoad<any[]>(() => (api.ready && isEmp ? api.hr.get(`/leaves?scope=mine&status=${status}`) : null), [api, status, isEmp]);
  const warns = useLoad<any[]>(() => (api.ready && isEmp ? api.hr.get("/me/warnings") : null), [api, isEmp]);
  const approvals = useLoad<any[]>(() => (api.ready ? api.hr.get("/leaves?scope=approve") : null), [api]);
  const reload = () => { bal.reload(); mine.reload(); };

  if (!bal.loading && !bal.data) return <PageCard title={tr("ลา")}><Alert type="warning" showIcon message={tr("ยังไม่มีทะเบียนพนักงานของผู้ใช้นี้ — แจ้ง HR")} /></PageCard>;
  return (
    <PageCard title={tr("ลา (ของฉัน)")} extra={<Space><Button href="/page/hr/leave-calendar">{tr("ปฏิทินการลา")}</Button><Button type="primary" size="large" onClick={() => setOpen(true)}>{tr("ขอลา")}</Button></Space>}>
      {!!approvals.data?.length && (
        <Card size="small" title={<Space>{tr("ใบลารอฉันอนุมัติ")}<Tag color="gold">{approvals.data.length}</Tag></Space>} style={{ marginBottom: 16 }}>
          <LeaveTable rows={approvals.data} mode="approve" onChanged={approvals.reload} />
        </Card>
      )}
      <MyBonus />
      <Card size="small" title={`${tr("วันลาปี")} ${year}`} style={{ marginBottom: 16 }}>
        <LeaveBalance data={bal.data} />
      </Card>
      <Card size="small" title={`${tr("วันหยุดบริษัทปี")} ${year}`} style={{ marginBottom: 16 }}>
        <HolidayList year={year} />
      </Card>
      <Card size="small" title={tr("ใบลาของฉัน")} extra={<Select size="small" value={status} onChange={setStatus} style={{ width: 130 }} options={[{ value: "all", label: tr("ทั้งหมด") }, { value: "pending", label: tr("รออนุมัติ") }, { value: "approved", label: tr("อนุมัติ") }]} />} style={{ marginBottom: 16 }}>
        <LeaveTable rows={mine.data || []} loading={mine.loading} mode="mine" onChanged={reload} />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ใบที่อนุมัติแล้วถ้าต้องการยกเลิก แจ้ง HR")}</Typography.Text>
      </Card>
      {!!warns.data?.length && (
        <Card size="small" title={tr("ใบเตือนของฉัน")}>
          <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={warns.data} columns={[
            { title: tr("วันที่"), dataIndex: "date", render: (d: string) => dayjs(d).format("DD/MM/YYYY") },
            { title: tr("ระดับ"), dataIndex: "level", render: (v: string) => tr(WARN[v] || v) },
            { title: tr("เรื่อง"), dataIndex: "subject" },
            { title: tr("รายละเอียด"), dataIndex: "detail" },
            { render: (_: any, w: any) => w.voidedAt && <Tag>{tr("ยกเลิกแล้ว")}{w.voidReason ? `: ${w.voidReason}` : ""}</Tag> },
          ]} />
        </Card>
      )}
      <LeaveForm open={open} onClose={() => setOpen(false)} onDone={reload} />
    </PageCard>
  );
}
