"use client";
// ส่วนแสดงนัดของผู้แทน ใช้ร่วมกันระหว่างหน้าแรก (/partner) และหน้านัดหมาย (/partner/appointments)
import { tr } from "@/app/lib/pif/i18n";
import { EnvironmentOutlined } from "@ant-design/icons";
import { Alert, Button, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";

const STATUS: Record<string, [string, string]> = { approved: [tr("นัดแล้ว"), "blue"], done: [tr("เสร็จแล้ว"), "green"], no_show: [tr("ไม่ได้มา"), "orange"], cancelled: [tr("ยกเลิก"), "default"] };
const WD = [tr("อา."), tr("จ."), tr("อ."), tr("พ."), tr("พฤ."), tr("ศ."), tr("ส.")];
export const hm = (v: any) => dayjs(v).format("HH:mm");
export const dayLabel = (v: any) => `${tr(WD[dayjs(v).day()])} ${dayjs(v).format("DD/MM/")}${dayjs(v).year() + 543}`;

export function ApptNotice({ x, onAck }: { x: any; onAck: (id: string) => void }) {
  return (
    <Alert
      type={x.notice === "cancelled" ? "error" : "warning"} showIcon style={{ marginBottom: 8 }}
      message={x.noticeText || (x.notice === "cancelled" ? tr("ร้านยกเลิกนัด") : tr("ร้านเลื่อนนัด"))}
      description={`${x.supplierName} · ${x.topic}${x.status === "approved" ? ` · ${tr("เวลาใหม่")} ${dayLabel(x.startAt)} ${hm(x.startAt)}–${hm(x.endAt)} · ${x.location}` : ""}`}
      action={<Button size="small" onClick={() => onAck(x.id)}>{tr("รับทราบ")}</Button>}
    />
  );
}

const MON = [tr("ม.ค."), tr("ก.พ."), tr("มี.ค."), tr("เม.ย."), tr("พ.ค."), tr("มิ.ย."), tr("ก.ค."), tr("ส.ค."), tr("ก.ย."), tr("ต.ค."), tr("พ.ย."), tr("ธ.ค.")];

// นัด 1 แถว: กล่องวันที่ด้านซ้าย + เวลา/สถานะ/เรื่อง/สถานที่
export function ApptLine({ x, extra }: { x: any; extra?: React.ReactNode }) {
  const d = dayjs(x.startAt);
  const off = x.status === "cancelled";
  return (
    <div style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid #f0f3f2", opacity: off ? 0.6 : 1 }}>
      <div style={{ width: 52, flex: "none", textAlign: "center", borderRadius: 10, background: off ? "#f0f2f1" : "#e6f3f0", color: off ? "#5d6b68" : "#0f7f6b", padding: "6px 0", lineHeight: 1.15 }}>
        <div style={{ fontSize: 11 }}>{tr(WD[d.day()])}</div>
        <div style={{ fontSize: 20, fontWeight: 700 }}>{d.date()}</div>
        <div style={{ fontSize: 11 }}>{tr(MON[d.month()])}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Space wrap size={4} style={{ width: "100%", justifyContent: "space-between" }}>
          <Space wrap size={4}>
            <Typography.Text strong>{hm(x.startAt)}–{hm(x.endAt)}</Typography.Text>
            <Tag color={STATUS[x.status]?.[1]} style={{ marginInlineEnd: 0 }}>{tr(STATUS[x.status]?.[0] || x.status)}</Tag>
            {x.rescheduleCount > 0 && <Tag color="purple">{tr("ร้านเลื่อนแล้ว")}</Tag>}
          </Space>
          {extra}
        </Space>
        <div><Typography.Text>{x.topic}</Typography.Text></div>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{x.supplierName} · {tr("พบ")} {x.hostName} · <EnvironmentOutlined /> {x.location}{x.cancelReason ? ` · ${x.cancelledBy === "rep" ? tr("คุณยกเลิก") : tr("ร้านยกเลิก")}: ${x.cancelReason}` : ""}</Typography.Text>
      </div>
    </div>
  );
}
