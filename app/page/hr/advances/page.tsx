"use client";
// เบิกล่วงหน้า / เงินกู้ (HR ช่วงที่ 5 — hr.pay.view, ขอแทน hr.pay.manage, อนุมัติ hr.pay.approve)
// เบิกล่วงหน้า = หักเต็มในรอบเงินเดือนถัดไป · เงินกู้ = หักงวดละเท่าที่ตั้ง · ยอดไม่พอหัก = ค้างรอบถัดไป
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Drawer, Form, Select, Space, Table, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { askText } from "@/app/lib/pif/leave-ui";
import { baht } from "@/app/lib/pif/bonus-ui";
import { AdvanceFields, advTag } from "@/app/lib/pif/pay-ui";

export default function HrAdvances() {
  const api = usePif();
  const { can, loaded, username } = usePerms("hr");
  const [status, setStatus] = useState<string>("");
  const list = useLoad<any[]>(() => (api.ready ? api.hr.get("/pay/advances", { params: status ? { status } : {} }) : null), [api, status]);
  const emps = useLoad<any[]>(() => (api.ready && can("hr.pay.manage") ? api.hr.get("/employees") : null), [api, can]);
  const [form, setForm] = useState<any | null>(null);

  if (loaded && !can("hr.pay.view")) return <PageCard title={tr("เบิกล่วงหน้า / เงินกู้")}><Alert type="warning" showIcon message={tr("ไม่มีสิทธิ์")} /></PageCard>;
  const approve = can("hr.pay.approve");
  const decide = async (id: string, act: "approve" | "reject") => {
    const note = act === "reject" ? await askText(tr("ไม่อนุมัติ — เหตุผล"), true) : undefined;
    if (act === "reject" && !note) return;
    if (await run(api.hr.post(`/pay/advances/${id}/${act}`, { note }), tr("บันทึกแล้ว"))) list.reload();
  };

  return (
    <PageCard title={tr("เบิกล่วงหน้า / เงินกู้")} extra={can("hr.pay.manage") && <Button type="primary" onClick={() => setForm({ kind: "advance", amount: null, installment: null, reason: "" })}>{tr("ขอแทนพนักงาน")}</Button>}>
      <Space style={{ marginBottom: 8 }}>
        <Select style={{ width: 200 }} value={status} onChange={setStatus} options={[{ value: "", label: tr("ทุกสถานะ") }, { value: "pending", label: tr("รออนุมัติ") }, { value: "approved", label: tr("อนุมัติ") }, { value: "rejected", label: tr("ไม่อนุมัติ") }, { value: "cancelled", label: tr("ยกเลิก") }]} />
      </Space>
      <Table
        size="small"
        rowKey="id"
        loading={list.loading}
        dataSource={list.data || []}
        pagination={{ pageSize: 50, hideOnSinglePage: true }}
        scroll={{ x: 900 }}
        columns={[
          { title: tr("วันที่ขอ"), dataIndex: "createdAt", render: (v: string) => dayjs(v).format("DD/MM/YY HH:mm") },
          { title: tr("ชื่อ"), render: (_: any, r: any) => r.employee?.displayName },
          { title: tr("ประเภท"), dataIndex: "kind", render: (v: string) => (v === "loan" ? tr("เงินกู้") : tr("เบิกล่วงหน้า")) },
          { title: tr("จำนวน"), dataIndex: "amount", align: "right", render: baht },
          { title: tr("ผ่อนงวดละ"), dataIndex: "installment", align: "right", render: (v: number | null) => (v ? baht(v) : "-") },
          { title: tr("หักแล้ว / คงเหลือ"), align: "right", render: (_: any, r: any) => (r.status === "approved" ? `${baht(r.paid)} / ${baht(r.remaining)}` : "-") },
          { title: tr("เหตุผล"), dataIndex: "reason" },
          { title: tr("สถานะ"), render: (_: any, r: any) => <Space direction="vertical" size={0}>{advTag(r.status)}{r.decidedBy && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.decidedBy}{r.decisionNote ? ` — ${r.decisionNote}` : ""}</Typography.Text>}</Space> },
          { render: (_: any, r: any) => r.status === "pending" && approve && r.requestedBy !== username && (
            <Space size={4}>
              <Button size="small" type="primary" onClick={() => decide(r.id, "approve")}>{tr("อนุมัติ")}</Button>
              <Button size="small" danger onClick={() => decide(r.id, "reject")}>{tr("ไม่อนุมัติ")}</Button>
            </Space>
          ) },
        ]}
      />

      <Drawer open={!!form} title={tr("ขอเบิก / กู้ แทนพนักงาน")} width={380} onClose={() => setForm(null)}
        extra={<Button type="primary" onClick={async () => { if (await run(api.hr.post("/pay/advances", form), tr("ส่งคำขอแล้ว"))) { setForm(null); list.reload(); } }}>{tr("บันทึก")}</Button>}>
        {form && (
          <Form layout="vertical">
            <Form.Item label={tr("พนักงาน")}><Select showSearch optionFilterProp="label" value={form.employeeId} onChange={(v) => setForm({ ...form, employeeId: v })} options={(emps.data || []).filter((e: any) => e.status === "active").map((e: any) => ({ value: e.id, label: e.displayName }))} /></Form.Item>
            <AdvanceFields form={form} setForm={setForm} />
          </Form>
        )}
      </Drawer>
    </PageCard>
  );
}

