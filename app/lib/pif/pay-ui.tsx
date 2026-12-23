"use client";
// เงินเดือน (HR ช่วงที่ 5) — ส่วนที่ใช้ร่วม: สถานะรอบ, รายการรับ/หักของแต่ละคน, สลิป
import { tr } from "@/app/lib/pif/i18n";
import { Button, Descriptions, Form, Input, InputNumber, Popconfirm, Select, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { baht, dmy } from "@/app/lib/pif/bonus-ui";

export const ROUND_STATUS: Record<string, [string, string]> = { draft: [tr("ร่าง — ยังแก้ได้"), "gold"], approved: [tr("อนุมัติแล้ว"), "blue"], paid: [tr("จ่ายแล้ว"), "green"] };
export const ADV_STATUS: Record<string, [string, string]> = { pending: [tr("รออนุมัติ"), "gold"], approved: [tr("อนุมัติ"), "green"], rejected: [tr("ไม่อนุมัติ"), "red"], cancelled: [tr("ยกเลิก"), "default"] };
export const advTag = (s: string) => <Tag color={ADV_STATUS[s]?.[1]}>{tr(ADV_STATUS[s]?.[0] || s)}</Tag>;

// รายการรับ/หัก + รายละเอียดที่มา (สาย ลา เตือน) ของหนึ่งคนในรอบ
export function PayItems({ line, onDeleteManual }: { line: any; onDeleteManual?: (id: string) => void }) {
  const items: any[] = line.items || [];
  const d = line.detail || {};
  return (
    <Space direction="vertical" size={8} style={{ width: "100%" }}>
      <Table
        size="small"
        rowKey={(i: any, idx) => `${i.code}-${i.id || i.ref || idx}`}
        pagination={false}
        dataSource={items}
        columns={[
          { title: tr("รายการ"), dataIndex: "label", render: (v: string, i: any) => <span>{v}{i.manual && <Tag style={{ marginLeft: 6 }}>{tr("ใส่เอง")}</Tag>}{i.note && <Typography.Text type="secondary" style={{ fontSize: 12 }}> — {i.note}</Typography.Text>}</span> },
          { title: tr("รับ"), align: "right", render: (_: any, i: any) => (i.kind === "earning" ? baht(i.amount) : "") },
          { title: tr("หัก"), align: "right", render: (_: any, i: any) => (i.kind === "deduction" ? baht(i.amount) : "") },
          ...(onDeleteManual ? [{ render: (_: any, i: any) => i.manual && i.id && <Popconfirm title={tr("ลบรายการนี้?")} onConfirm={() => onDeleteManual(i.id)}><Button size="small" danger type="link">{tr("ลบ")}</Button></Popconfirm> }] : []),
        ]}
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0}><b>{tr("รวม")} · {tr("สุทธิ")} {baht(line.net)}</b></Table.Summary.Cell>
            <Table.Summary.Cell index={1} align="right">{baht(line.earnings)}</Table.Summary.Cell>
            <Table.Summary.Cell index={2} align="right">{baht(line.deductions)}</Table.Summary.Cell>
            {onDeleteManual && <Table.Summary.Cell index={3} />}
          </Table.Summary.Row>
        )}
      />
      <Space wrap size={[4, 4]}>
        {d.rate ? <Tag>{tr("อัตราต่อวัน")} {baht(d.rate)}</Tag> : null}
        {d.absentDays ? <Tag color="red">{tr("ขาด")} {d.absentDays} {tr("วัน")}</Tag> : null}
        {d.unpaidLeaveDays ? <Tag color="purple">{tr("ลาไม่ได้ค่าจ้าง")} {d.unpaidLeaveDays} {tr("วัน")}</Tag> : null}
        {(d.late || []).map((x: any) => <Tag key={x.date} color="orange">{tr("สาย")} {dayjs(x.date).format("DD/MM")} {x.minutes} {tr("นาที")}</Tag>)}
        {(d.leaves || []).map((x: any, i: number) => <Tag key={i} color="geekblue">{dayjs(x.date).format("DD/MM")} {x.label}{x.unpaid ? ` (${tr("ไม่ได้ค่าจ้าง")} ${x.unpaid})` : ""}</Tag>)}
        {(d.leavePenaltyDates || []).map((x: string) => <Tag key={x} color="volcano">{dayjs(x).format("DD/MM")} {tr("ลาเกินสิทธิ์รวม")}</Tag>)}
      </Space>
      {!!d.warnings?.length && <Typography.Text type="warning" style={{ fontSize: 12 }}>{d.warnings.join(" · ")}</Typography.Text>}
    </Space>
  );
}

// สลิปของฉัน (รอบที่อนุมัติ/จ่ายแล้ว)
export function Payslip({ slip }: { slip: any }) {
  const { round, line } = slip;
  return (
    <Space direction="vertical" style={{ width: "100%" }}>
      <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
        <Descriptions.Item label={tr("รอบ")}>{round.name}</Descriptions.Item>
        <Descriptions.Item label={tr("ช่วง")}>{dmy(round.periodFrom)} – {dmy(round.periodTo)}</Descriptions.Item>
        <Descriptions.Item label={tr("วันจ่าย")}>{dmy(round.payDate)}</Descriptions.Item>
        <Descriptions.Item label={tr("รับเงิน")}>{line.payMethod === "cash" ? tr("เงินสด") : line.bank ? `${tr("โอน")} ${line.bank.code} ···${line.bank.last4}` : tr("โอน")}</Descriptions.Item>
      </Descriptions>
      <PayItems line={line} />
    </Space>
  );
}

// ช่องกรอกคำขอเบิก/กู้ (ใช้ทั้งหน้า HR ขอแทน และหน้าของฉัน)
export function AdvanceFields({ form, setForm }: { form: any; setForm: (v: any) => void }) {
  return (
    <>
      <Form.Item label={tr("ประเภท")}><Select value={form.kind} onChange={(v) => setForm({ ...form, kind: v })} options={[{ value: "advance", label: tr("เบิกล่วงหน้า (หักเต็มรอบถัดไป)") }, { value: "loan", label: tr("เงินกู้ (ผ่อนหักทุกรอบ)") }]} /></Form.Item>
      <Form.Item label={tr("จำนวนเงิน (บาท)")}><InputNumber style={{ width: "100%" }} min={0} value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} /></Form.Item>
      {form.kind === "loan" && <Form.Item label={tr("ผ่อนงวดละ (บาท)")}><InputNumber style={{ width: "100%" }} min={0} value={form.installment} onChange={(v) => setForm({ ...form, installment: v })} /></Form.Item>}
      <Form.Item label={tr("เหตุผล (จำเป็น)")}><Input.TextArea rows={2} maxLength={500} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Form.Item>
    </>
  );
}
