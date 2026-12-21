"use client";
// โบนัสประจำปี (HR ช่วงที่ 3) — ส่วนที่ใช้ร่วม: ตัวเลขเงิน, รายการวันที่หัก, การ์ด "โบนัสของฉัน"
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Card, Descriptions, Empty, List, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useLoad, usePif } from "@/app/lib/pif/api";

export const baht = (n: number | null | undefined) => (n === null || n === undefined ? "-" : Number(n).toLocaleString("th-TH", { minimumFractionDigits: 0, maximumFractionDigits: 2 }));
export const dmy = (d?: string | null) => (d ? dayjs(d).format("DD/MM/YYYY") : "-");

export function DeductList({ dates, warnings }: { dates?: { date: string; reasons: string[] }[]; warnings?: { date: string; subject: string }[] }) {
  if (!dates?.length && !warnings?.length) return <Typography.Text type="secondary">{tr("ไม่มีวันที่ถูกหัก")}</Typography.Text>;
  return (
    <Space direction="vertical" size={4} style={{ width: "100%" }}>
      {!!dates?.length && (
        <Space wrap size={[4, 4]}>
          {dates.map((d) => (
            <Tag key={d.date} color={d.reasons.includes("ขาด") ? "red" : "purple"}>
              {dayjs(d.date).format("DD/MM/YY")} {d.reasons.join(" + ")}
            </Tag>
          ))}
        </Space>
      )}
      {!!warnings?.length && (
        <Space wrap size={[4, 4]}>
          {warnings.map((w, i) => (
            <Tag key={i} color="volcano">
              {tr("ใบเตือน")} {dayjs(w.date).format("DD/MM/YY")}: {w.subject}
            </Tag>
          ))}
        </Space>
      )}
    </Space>
  );
}

function Breakdown({ x, round }: { x: any; round: any }) {
  return (
    <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
      <Descriptions.Item label={tr("ยอดเต็ม")}>{baht(x.gross)} ({baht(round.dailyRate)} × {round.fullDays})</Descriptions.Item>
      <Descriptions.Item label={tr("หัก")}>
        {x.deductDays} {tr("วัน")} = {baht(x.deduction)}
        <Typography.Text type="secondary"> ({tr("ขาด")} {x.absentDays} · {tr("ลา")} {x.leaveDays} · {tr("ใบเตือน")} {x.warningCount})</Typography.Text>
      </Descriptions.Item>
      {!!x.adjust && <Descriptions.Item label={tr("ปรับโดย HR")}>{baht(x.adjust)} {x.adjustReason ? `— ${x.adjustReason}` : ""}</Descriptions.Item>}
      {x.detail?.vacationRemaining !== undefined && x.detail?.vacationRemaining !== null && <Descriptions.Item label={tr("พักร้อนคงเหลือ")}>{x.detail.vacationRemaining} {tr("วัน")}</Descriptions.Item>}
    </Descriptions>
  );
}

// การ์ด "โบนัสของฉัน" (H-16 พนักงานเห็นยอดตัวเอง) — รอบที่ยังไม่ล็อก = ประมาณการ, ล็อกแล้ว = ยอดจริง
export function MyBonus() {
  const api = usePif();
  const d = useLoad<any>(() => (api.ready ? api.hr.get("/me/bonus") : null), [api]);
  if (!d.data || (!d.data.estimates?.length && !d.data.rounds?.length)) return null;
  return (
    <Card size="small" title={tr("โบนัสของฉัน")} style={{ marginBottom: 16 }}>
      <List
        itemLayout="vertical"
        dataSource={[...d.data.estimates.map((e: any) => ({ round: e.round, x: e.estimate, est: true })), ...d.data.rounds.map((r: any) => ({ round: r.round, x: { ...r.line, deductDates: r.line.detail?.deductDates }, est: false }))]}
        renderItem={({ round, x, est }: any) => (
          <List.Item key={round.id}>
            <Space wrap style={{ marginBottom: 8 }}>
              <Typography.Text strong>{round.name}</Typography.Text>
              <Typography.Text type="secondary">{dmy(round.periodFrom)} – {dmy(round.periodTo)} · {tr("จ่าย")} {dmy(round.payDate)}</Typography.Text>
              {est ? <Tag color="gold">{tr("ประมาณการ")}</Tag> : <Tag color="green">{tr("ยอดจริง")}</Tag>}
              <Typography.Title level={4} style={{ margin: 0 }}>{x.eligible || x.amount > 0 ? `${baht(x.amount)} ${tr("บาท")}` : tr("ไม่ได้รับ")}</Typography.Title>
            </Space>
            {!x.eligible && x.reason && <Alert type="warning" showIcon message={x.reason} style={{ marginBottom: 8 }} />}
            {est && <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{tr("นับถึง")} {dmy(x.detail?.countedTo)} — {tr("ยอดอาจเปลี่ยนจนกว่า HR ล็อกรอบ")}{x.detail?.pendingLeaves ? ` · ${tr("มีใบลารออนุมัติ")} ${x.detail.pendingLeaves} ${tr("ใบ")}` : ""}</Typography.Paragraph>}
            <Breakdown x={x} round={round} />
            <div style={{ marginTop: 8 }}>
              <DeductList dates={x.deductDates || x.detail?.deductDates} warnings={x.detail?.warnings} />
            </div>
          </List.Item>
        )}
        locale={{ emptyText: <Empty description={tr("ยังไม่มีรอบโบนัส")} /> }}
      />
    </Card>
  );
}
