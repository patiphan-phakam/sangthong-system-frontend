"use client";
// หน้าแรกผู้แทน: ทักทาย + ทางลัด · สิ่งที่ต้องทำ (รวมทุกเรื่อง) · งานค้างต่อบริษัท/แผนก · นัดที่จะถึง · ประกาศจากร้าน
// ข้อมูลโหลดตอนเปิดหน้า/กดรีเฟรช — ไม่ดึงซ้ำอัตโนมัติ
import { tr } from "@/app/lib/pif/i18n";
import { dateTime } from "@/app/lib/pif/labels";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { ApptLine, ApptNotice } from "@/app/lib/pif/rep-appt";
import {
  CalendarOutlined, CarOutlined, CheckCircleOutlined, ExperimentOutlined, FileAddOutlined, FileSearchOutlined, InboxOutlined, NotificationOutlined, PushpinFilled,
  ReloadOutlined, RollbackOutlined, ShoppingCartOutlined, StopOutlined, TagsOutlined,
} from "@ant-design/icons";
import { Alert, Badge, Button, Col, Empty, Modal, Row, Skeleton, Typography } from "antd";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PartnerShell, useRepMe } from "./shell";
import { BRAND, Pill, Section, StatTile, TodoRow } from "./ui";

const PROPOSAL_STATUS: Record<string, [string, "teal" | "orange" | "red" | "gray"]> = { approved: [tr("ร้านรับแล้ว"), "teal"], rejected: [tr("ร้านไม่รับ"), "red"], needs_change: [tr("ร้านขอให้แก้"), "orange"] };

function Hero({ onReload, busy }: { onReload: () => void; busy: boolean }) {
  const { me } = useRepMe();
  const today = new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const companies = Array.from(new Set(me?.reps.map((r) => r.supplierName)));
  return (
    <div style={{ borderRadius: 18, padding: "20px 22px", marginBottom: 16, color: "#fff", background: `linear-gradient(120deg, ${BRAND.primaryDark}, ${BRAND.primary} 60%, #2f9b86)`, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", right: -40, top: -40, width: 180, height: 180, borderRadius: "50%", background: "rgba(240,124,30,.35)" }} />
      <div style={{ position: "absolute", right: 60, bottom: -60, width: 140, height: 140, borderRadius: "50%", background: "rgba(255,255,255,.08)" }} />
      <div style={{ position: "relative" }}>
        <div style={{ opacity: 0.85, fontSize: 13 }}>{today}</div>
        <div style={{ fontSize: 22, fontWeight: 700, margin: "2px 0 4px" }}>{tr("สวัสดี")} {me?.nickname || me?.displayName}</div>
        <div style={{ opacity: 0.85, fontSize: 13, marginBottom: 14 }}>{companies.join(" · ")}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href="/partner/appointments"><Button icon={<CalendarOutlined />}>{tr("จองนัด")}</Button></Link>
          <Link href="/partner/products?new=1"><Button icon={<ExperimentOutlined />}>{tr("เสนอสินค้าใหม่")}</Button></Link>
          <Link href="/partner/documents?new=1"><Button icon={<FileAddOutlined />}>{tr("แนบเอกสาร")}</Button></Link>
          <Button ghost icon={<ReloadOutlined />} loading={busy} onClick={onReload}>{tr("รีเฟรช")}</Button>
        </div>
      </div>
    </div>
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
  const ackProposal = (id: string) => partnerApi.post(`/product-proposals/${id}/ack`).then(load);
  if (!data) return (<><Hero onReload={load} busy /><Skeleton active paragraph={{ rows: 8 }} /></>);

  // สิ่งที่ต้องทำ — รวมจากทุกบริษัท/ทุกเรื่อง
  const todos: JSX.Element[] = [];
  for (const g of data.groups) {
    const c = g.counts, base = `/partner/work/${g.repId}`, who = `${g.supplierName} · ${g.departmentName}`;
    if (c.returnsNeedAck) todos.push(<TodoRow key={`r${g.repId}`} tone="red" title={tr("มีสินค้าคืนค้าง {0} รายการ — ต้องกดรับทราบก่อนตอบ PO", c.returnsPending)} detail={who} action={<Link href={base}><Button size="small" danger>{tr("ไปรับทราบ")}</Button></Link>} />);
    if (c.poWaitingReply) todos.push(<TodoRow key={`p${g.repId}`} tone="orange" title={tr("PO รอคุณตอบ {0} ใบ", c.poWaitingReply)} detail={who} action={<Link href={base}><Button size="small" type="primary">{tr("ตอบ PO")}</Button></Link>} />);
    if (c.poToShip) todos.push(<TodoRow key={`s${g.repId}`} tone="blue" title={tr("รอแจ้งจัดส่ง {0} ใบ", c.poToShip)} detail={who} action={<Link href={base}><Button size="small">{tr("แจ้งส่ง")}</Button></Link>} />);
  }
  for (const p of data.productProposals?.notices || []) {
    const [label, tone] = PROPOSAL_STATUS[p.status] || [tr("อัปเดต"), "gray"];
    todos.push(<TodoRow key={`pp${p.id}`} tone={tone === "teal" ? "teal" : tone === "red" ? "red" : "orange"} title={<>{tr(label)}: {p.nameTh}{p.masterProductCode ? ` (${p.masterProductCode})` : ""}</>} detail={p.staffNote} action={<span style={{ display: "flex", gap: 6 }}><Link href="/partner/products"><Button size="small">{tr("ดู")}</Button></Link><Button size="small" onClick={() => ackProposal(p.id)}>{tr("รับทราบ")}</Button></span>} />);
  }
  const apptNotices = data.appointments?.notices || [];

  return (
    <>
      <Hero onReload={load} busy={busy} />
      <Row gutter={16}>
        <Col xs={24} xl={16}>
          {(todos.length > 0 || apptNotices.length > 0) && (
            <Section title={tr("สิ่งที่ต้องทำ")} icon={<CheckCircleOutlined />} extra={<Badge count={todos.length + apptNotices.length} />}>
              {apptNotices.map((x: any) => <ApptNotice key={x.id} x={x} onAck={(id) => partnerApi.post(`/appt/${id}/ack`).then(load)} />)}
              {todos}
            </Section>
          )}
          {!data.groups.length && <Alert type="info" showIcon message={tr("บัญชีนี้ยังไม่ได้ผูกกับบริษัท — ติดต่อร้าน")} style={{ marginBottom: 16 }} />}
          {data.groups.map((g: any) => {
            const c = g.counts;
            const base = `/partner/work/${g.repId}`;
            return (
              <Section
                key={g.repId}
                icon={<ShoppingCartOutlined />}
                title={<span>{g.supplierName} <Typography.Text type="secondary" style={{ fontWeight: 400, fontSize: 13 }}>· {tr("แผนก")} {g.departmentName}</Typography.Text></span>}
                extra={<Link href={base}><Button size="small" type="primary">{tr("เปิดงาน")}</Button></Link>}
              >
                {g.error && <Alert type="warning" showIcon message={g.error} style={{ marginBottom: 12 }} />}
                <Row gutter={[10, 10]}>
                  <Col xs={12} md={8}><StatTile label={tr("PO รอคุณตอบ")} value={c.poWaitingReply ?? "-"} icon={<FileSearchOutlined />} tone="orange" alert={!!c.poWaitingReply} href={base} /></Col>
                  <Col xs={12} md={8}><StatTile label={tr("PO ค้างทั้งหมด")} value={c.poOpen ?? "-"} icon={<InboxOutlined />} tone="teal" href={base} /></Col>
                  <Col xs={12} md={8}><StatTile label={tr("รอแจ้งจัดส่ง")} value={c.poToShip ?? "-"} icon={<CarOutlined />} tone="blue" alert={!!c.poToShip} href={base} /></Col>
                  <Col xs={12} md={8}><StatTile label={tr("ของคืนค้าง")} value={c.returnsPending ?? "-"} icon={<RollbackOutlined />} tone="red" alert={!!c.returnsNeedAck} href={base} /></Col>
                  <Col xs={12} md={8}><StatTile label={tr("ดีลรอร้านตรวจ")} value={c.dealsPending ?? "-"} icon={<TagsOutlined />} tone="purple" href={`${base}?tab=deals`} /></Col>
                  <Col xs={12} md={8}><StatTile label={tr("ข้อเสนอรอร้านตรวจ")} value={c.proposalsPending ?? "-"} icon={<ExperimentOutlined />} tone="gray" href={base} /></Col>
                </Row>
                {c.poCancelled > 0 && <div style={{ marginTop: 10 }}><Pill tone="red"><StopOutlined /> {tr("ร้านยกเลิก PO {0} ใบ (30 วันล่าสุด)", c.poCancelled)}</Pill></div>}
              </Section>
            );
          })}
        </Col>
        <Col xs={24} xl={8}>
          <Section title={tr("นัดที่จะถึง")} icon={<CalendarOutlined />} extra={<Link href="/partner/appointments"><Button size="small" type="link">{tr("จองนัด")}</Button></Link>}>
            {!data.appointments?.upcoming.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ยังไม่มีนัดที่จะถึง")} /> : data.appointments.upcoming.map((x: any) => <ApptLine key={x.id} x={x} />)}
          </Section>
          <Section title={tr("สินค้าใหม่ที่เสนอ")} icon={<ExperimentOutlined />} extra={<Link href="/partner/products"><Button size="small" type="link">{tr("ทั้งหมด")}</Button></Link>}>
            {[
              [tr("รอร้านตรวจ"), data.productProposals?.submitted ?? 0, <InboxOutlined key="i" />, BRAND.primary],
              [tr("ร้านขอให้แก้"), data.productProposals?.needsChange ?? 0, <RollbackOutlined key="r" />, BRAND.accent],
              [tr("ร้านรับแล้ว"), data.productProposals?.approved ?? 0, <CheckCircleOutlined key="c" />, BRAND.primary],
            ].map(([label, n, icon, color]: any) => (
              <Link key={label} href="/partner/products" style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #f0f3f2", color: BRAND.ink, textDecoration: "none" }}>
                <span style={{ color, fontSize: 16 }}>{icon}</span>
                <span style={{ flex: 1 }}>{label}</span>
                <b style={{ fontSize: 18, color: n && color === BRAND.accent ? BRAND.accent : BRAND.ink }}>{n}</b>
              </Link>
            ))}
          </Section>
          <Section title={tr("ประกาศจากร้าน")} icon={<NotificationOutlined />} extra={data.unreadAnnouncements > 0 && <Badge count={data.unreadAnnouncements} />}>
            {!data.announcements.length ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("ยังไม่มีประกาศ")} />
            ) : (
              data.announcements.slice(0, 8).map((a: any) => (
                <div key={a.id} onClick={() => read(a)} style={{ cursor: "pointer", padding: "10px 0", borderBottom: "1px solid #f0f3f2" }}>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    {a.pinned && <PushpinFilled style={{ color: BRAND.accent }} />}
                    {!a.read && <Badge status="processing" />}
                    <Typography.Text strong={!a.read} ellipsis style={{ flex: 1 }}>{a.title}</Typography.Text>
                  </div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateTime(a.startsAt)}</Typography.Text>
                </div>
              ))
            )}
          </Section>
        </Col>
      </Row>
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
