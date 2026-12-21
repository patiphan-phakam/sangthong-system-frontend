"use client";
// ส่วนแสดงนัดของผู้แทน ใช้ร่วมกันระหว่างหน้าแรก (/partner) และหน้านัดหมาย (/partner/appointments)
import { tr } from "@/app/lib/pif/i18n";
import { EnvironmentOutlined } from "@ant-design/icons";
import { Alert, Button, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";

const STATUS: Record<string, [string, string]> = { approved: ["นัดแล้ว", "blue"], done: ["เสร็จแล้ว", "green"], no_show: ["ไม่ได้มา", "orange"], cancelled: ["ยกเลิก", "default"] };
const WD = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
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

export function ApptLine({ x, extra }: { x: any; extra?: React.ReactNode }) {
  return (
    <div style={{ padding: "8px 0", borderBottom: "1px solid #f0f0f0" }}>
      <Space wrap size={4} style={{ width: "100%", justifyContent: "space-between" }}>
        <Space wrap size={4}>
          <Typography.Text strong>{dayLabel(x.startAt)} {hm(x.startAt)}–{hm(x.endAt)}</Typography.Text>
          <Tag color={STATUS[x.status]?.[1]}>{tr(STATUS[x.status]?.[0] || x.status)}</Tag>
          {x.rescheduleCount > 0 && <Tag color="purple">{tr("ร้านเลื่อนแล้ว")}</Tag>}
        </Space>
        {extra}
      </Space>
      <div><Typography.Text>{x.topic}</Typography.Text> <Typography.Text type="secondary">· {x.supplierName} · {tr("พบ")} {x.hostName}</Typography.Text></div>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}><EnvironmentOutlined /> {x.location}{x.cancelReason ? ` · ${x.cancelledBy === "rep" ? tr("คุณยกเลิก") : tr("ร้านยกเลิก")}: ${x.cancelReason}` : ""}</Typography.Text>
    </div>
  );
}
