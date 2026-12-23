"use client";
// สลิปเงินเดือน + เบิก/กู้ ของฉัน (HR ช่วงที่ 5 — ทุกคนที่มีทะเบียนพนักงาน): เห็นเฉพาะรอบที่อนุมัติแล้ว · ขอเบิก/กู้ → รออนุมัติ
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, Drawer, Empty, Form, Select, Space, Table, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { baht } from "@/app/lib/pif/bonus-ui";
import { AdvanceFields, advTag, Payslip } from "@/app/lib/pif/pay-ui";

export default function MyPayslip() {
  const api = usePif();
  const slips = useLoad<any[]>(() => (api.ready ? api.hr.get("/me/payslips") : null), [api]);
  const adv = useLoad<any[]>(() => (api.ready ? api.hr.get("/me/advances") : null), [api]);
  const [sel, setSel] = useState<string | undefined>();
  const [form, setForm] = useState<any | null>(null);
  useEffect(() => { if (!sel && slips.data?.length) setSel(slips.data[0].round.id); }, [slips.data, sel]);
  const slip = (slips.data || []).find((s) => s.round.id === sel);
  const noEmp = !slips.loading && slips.data === undefined; // ยังไม่มีทะเบียนพนักงาน (API ตอบ 403)

  return (
    <PageCard title={tr("สลิปเงินเดือนของฉัน")}>
      {noEmp && <Alert type="warning" showIcon message={tr("ยังไม่มีทะเบียนพนักงาน — ติดต่อ HR")} />}
      {!slips.loading && !noEmp && !slips.data?.length && <Empty description={tr("ยังไม่มีสลิป (แสดงเมื่อรอบเงินเดือนอนุมัติแล้ว)")} />}
      {!!slips.data?.length && (
        <Card size="small" style={{ marginBottom: 12 }}>
          <Select style={{ minWidth: 280, marginBottom: 12 }} value={sel} onChange={setSel} options={slips.data.map((s) => ({ value: s.round.id, label: `${s.round.name} — ${baht(s.line.net)} ${tr("บาท")}` }))} />
          {slip && <Payslip slip={slip} />}
        </Card>
      )}
      <Card size="small" title={tr("เบิกล่วงหน้า / เงินกู้ ของฉัน")} extra={!noEmp && <Button onClick={() => setForm({ kind: "advance", amount: null, installment: null, reason: "" })}>{tr("ขอเบิก / กู้")}</Button>}>
        <Table
          size="small"
          rowKey="id"
          loading={adv.loading}
          dataSource={adv.data || []}
          pagination={false}
          scroll={{ x: 700 }}
          locale={{ emptyText: tr("ไม่มีคำขอ") }}
          columns={[
            { title: tr("วันที่ขอ"), dataIndex: "createdAt", render: (v: string) => dayjs(v).format("DD/MM/YY") },
            { title: tr("ประเภท"), dataIndex: "kind", render: (v: string) => (v === "loan" ? tr("เงินกู้") : tr("เบิกล่วงหน้า")) },
            { title: tr("จำนวน"), dataIndex: "amount", align: "right", render: baht },
            { title: tr("คงเหลือ"), align: "right", render: (_: any, r: any) => (r.status === "approved" ? baht(r.remaining) : "-") },
            { title: tr("สถานะ"), render: (_: any, r: any) => <Space direction="vertical" size={0}>{advTag(r.status)}{r.decisionNote && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.decisionNote}</Typography.Text>}</Space> },
            { render: (_: any, r: any) => r.status === "pending" && <Button size="small" onClick={async () => { if (await run(api.hr.post(`/me/advances/${r.id}/cancel`), tr("ยกเลิกแล้ว"))) adv.reload(); }}>{tr("ยกเลิก")}</Button> },
          ]}
        />
      </Card>
      <Drawer open={!!form} title={tr("ขอเบิก / กู้")} width={380} onClose={() => setForm(null)}
        extra={<Button type="primary" onClick={async () => { if (await run(api.hr.post("/me/advances", form), tr("ส่งคำขอแล้ว — รออนุมัติ"))) { setForm(null); adv.reload(); } }}>{tr("ส่งคำขอ")}</Button>}>
        {form && <Form layout="vertical"><AdvanceFields form={form} setForm={setForm} /></Form>}
      </Drawer>
    </PageCard>
  );
}
