"use client";
// หน้าแรกผู้แทน: งานค้างต่อบริษัท/แผนก + ประกาศจากร้าน (ข้อมูลโหลดตอนเปิดหน้า/กดรีเฟรช — ไม่ดึงซ้ำอัตโนมัติ)
import { tr } from "@/app/lib/pif/i18n";
import { dateTime } from "@/app/lib/pif/labels";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { CalendarOutlined, NotificationOutlined, PushpinFilled, ReloadOutlined } from "@ant-design/icons";
import { Alert, Badge, Button, Card, Col, Empty, Modal, Row, Space, Spin, Statistic, Tag, Typography } from "antd";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PartnerShell } from "./shell";
import { ApptLine, ApptNotice } from "@/app/lib/pif/rep-appt";

function Counter({ label, value, warn, href }: { label: string; value: number | null; warn?: boolean; href: string }) {
  return (
    <Link href={href}>
      <Card size="small" hoverable style={{ height: "100%", borderColor: warn && value ? "#fa8c16" : undefined }}>
        <Statistic title={label} value={value ?? "-"} valueStyle={{ color: warn && value ? "#d46b08" : undefined, fontSize: 22 }} />
      </Card>
    </Link>
  );
}

function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<any>(null);
  const load = useCallback(() => {
    setBusy(true);
    partnerApi.get("/dashboard").then((r) => setData(r.data)).finally(() => setBusy(false));
  }, []);
  useEffect(load, [load]);
  const read = (a: any) => {
    setOpen(a);
    if (!a.read) partnerApi.post(`/announcements/${a.id}/read`).then(() => setData((d: any) => ({ ...d, unreadAnnouncements: Math.max(0, d.unreadAnnouncements - 1), announcements: d.announcements.map((x: any) => (x.id === a.id ? { ...x, read: true } : x)) })));
  };
  if (!data) return <Spin style={{ display: "block", margin: "80px auto" }} />;
  return (
    <>
      <Card
        size="small"
        style={{ marginBottom: 12 }}
        title={<Space><NotificationOutlined />{tr("ประกาศจากร้าน")}{data.unreadAnnouncements > 0 && <Badge count={data.unreadAnnouncements} />}</Space>}
        extra={<Button size="small" icon={<ReloadOutlined />} loading={busy} onClick={load}>{tr("รีเฟรช")}</Button>}
      >
        {!data.announcements.length ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ยังไม่มีประกาศ")} />
        ) : (
          data.announcements.slice(0, 8).map((a: any) => (
            <div key={a.id} onClick={() => read(a)} style={{ cursor: "pointer", padding: "6px 0", borderBottom: "1px solid #f0f0f0" }}>
              <Space wrap size={4}>
                {a.pinned && <PushpinFilled style={{ color: "#fa541c" }} />}
                {!a.read && <Badge status="processing" />}
                <Typography.Text strong={!a.read}>{a.title}</Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateTime(a.startsAt)}</Typography.Text>
              </Space>
            </div>
          ))
        )}
      </Card>
      <Card size="small" style={{ marginBottom: 12 }} title={<Space><CalendarOutlined />{tr("นัดกับร้าน")}{data.appointments?.notices.length > 0 && <Badge count={data.appointments.notices.length} />}</Space>} extra={<Link href="/partner/appointments"><Button size="small" type="primary">{tr("จองนัด")}</Button></Link>}>
        {(data.appointments?.notices || []).map((x: any) => <ApptNotice key={x.id} x={x} onAck={(id) => partnerApi.post(`/appt/${id}/ack`).then(load)} />)}
        {!data.appointments?.upcoming.length ? <Typography.Text type="secondary">{tr("ยังไม่มีนัดที่จะถึง")}</Typography.Text> : data.appointments.upcoming.map((x: any) => <ApptLine key={x.id} x={x} />)}
      </Card>
      {!data.groups.length && <Alert type="info" showIcon message={tr("บัญชีนี้ยังไม่ได้ผูกกับบริษัท — ติดต่อร้าน")} />}
      {data.groups.map((g: any) => {
        const c = g.counts;
        const base = `/partner/work/${g.repId}`;
        return (
          <Card key={g.repId} size="small" style={{ marginBottom: 12 }} title={<span>{g.supplierName} <Typography.Text type="secondary" style={{ fontWeight: 400 }}>· {tr("แผนก")} {g.departmentName}</Typography.Text></span>} extra={<Link href={base}><Button size="small" type="primary">{tr("เปิดงาน")}</Button></Link>}>
            {g.error && <Alert type="warning" showIcon message={g.error} style={{ marginBottom: 8 }} />}
            {c.returnsNeedAck && <Alert type="error" showIcon style={{ marginBottom: 8 }} message={tr("มีสินค้าคืนค้าง {0} รายการ — ต้องกดรับทราบก่อนตอบ PO", c.returnsPending)} action={<Link href={base}><Button size="small">{tr("ดู")}</Button></Link>} />}
            <Row gutter={[8, 8]}>
              <Col xs={12} sm={8} md={6} lg={4}><Counter label={tr("PO รอคุณตอบ")} value={c.poWaitingReply} warn href={base} /></Col>
              <Col xs={12} sm={8} md={6} lg={4}><Counter label={tr("PO ค้างทั้งหมด")} value={c.poOpen} href={base} /></Col>
              <Col xs={12} sm={8} md={6} lg={4}><Counter label={tr("รอแจ้งจัดส่ง")} value={c.poToShip} warn href={base} /></Col>
              <Col xs={12} sm={8} md={6} lg={4}><Counter label={tr("ของคืนค้าง")} value={c.returnsPending} warn={c.returnsNeedAck} href={base} /></Col>
              <Col xs={12} sm={8} md={6} lg={4}><Counter label={tr("ดีลรอร้านตรวจ")} value={c.dealsPending} href={`${base}?tab=deals`} /></Col>
              <Col xs={12} sm={8} md={6} lg={4}><Counter label={tr("ข้อเสนอรอร้านตรวจ")} value={c.proposalsPending} href={base} /></Col>
            </Row>
            {c.poCancelled > 0 && <Tag color="red" style={{ marginTop: 8 }}>{tr("ร้านยกเลิก PO {0} ใบ (30 วันล่าสุด)", c.poCancelled)}</Tag>}
          </Card>
        );
      })}
      <Modal open={!!open} title={open?.title} onCancel={() => setOpen(null)} footer={null}>
        <Typography.Paragraph style={{ whiteSpace: "pre-wrap" }}>{open?.body}</Typography.Paragraph>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{open && dateTime(open.startsAt)}{open?.endsAt ? ` – ${dateTime(open.endsAt)}` : ""}</Typography.Text>
      </Modal>
    </>
  );
}

export default function Page() {
  return <PartnerShell><Dashboard /></PartnerShell>;
}
