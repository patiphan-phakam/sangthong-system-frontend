"use client";
// ภาพรวมงานคืนสินค้าและ CN (spec §24) — การ์ด + เกิน SLA
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Card, Col, List, Row, Spin, Statistic, Typography } from "antd";
import Link from "next/link";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";

export default function ReturnsOverview() {
  const api = usePif();
  const d = useLoad<any>(() => (api.ready ? api.returns.get("/dashboard") : null), [api]).data;
  if (!d) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  const card = (title: string, value: any, sub: string, href: string, warn = false) => (
    <Col xs={12} md={8} xl={6}>
      <Link href={href}>
        <Card hoverable size="small">
          <Statistic title={title} value={value} valueStyle={warn && value ? { color: "#cf1322" } : undefined} />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{sub}</Typography.Text>
        </Card>
      </Link>
    </Col>
  );
  return (
    <div>
      <Card style={{ marginBottom: 12 }}><Typography.Title level={3} style={{ margin: 0 }}>{tr("ภาพรวมงานคืนสินค้าและ CN")}</Typography.Title></Card>
      {d.staleInspect > 0 && <Alert style={{ marginBottom: 12 }} type="warning" showIcon message={tr("มี {0} บรรทัด ถึงคลังแล้วรอตรวจนานเกินกำหนด", d.staleInspect)} />}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {card(tr("🔴 รับคืนวันนี้"), d.today, tr("ใบรับคืน"), "/page/returns/inspect?view=all")}
        {card(tr("🟡 รอตรวจ / รอระบุรายการ"), d.toInspect + d.needItems, tr("{0} บรรทัดยังไม่ระบุรายการ", d.needItems), "/page/returns/inspect")}
        {card(tr("⏳ รอพี่แจ็คอนุมัติ"), d.pendingApproval, tr("กลับสต๊อก / ตัดทิ้ง"), "/page/returns/inspect")}
        {card(tr("🟠 รอส่งบริษัท"), d.waitSupplier, tr("บรรทัด"), "/page/returns/supplier")}
        {card(tr("🔵 อยู่กับบริษัท"), d.atSupplier, tr("ใบส่งคืน รอผล"), "/page/returns/supplier")}
        {card(tr("⚠️ เกิน SLA"), d.overdue.length, tr("ใบที่ผู้แทนยังไม่ตอบ"), "/page/returns/supplier", true)}
        {card(tr("🟤 CN รอตรวจ / อนุมัติ"), d.cnPendingCheck + d.cnPendingApproval, tr("รอตรวจ {0} · รอพี่แจ็ค {1}", d.cnPendingCheck, d.cnPendingApproval), "/page/returns/credits")}
        {card(tr("🟢 รอของชดเชยจากบริษัท"), d.waitGoods, tr("ใบส่งคืน"), "/page/returns/supplier")}
        {card(tr("👥 รอลูกค้าเลือก"), d.waitCustomerChoice, tr("บริษัทไม่อนุมัติ"), "/page/returns/inspect")}
        {card(tr("🚚 รอส่งคืนลูกค้า"), d.deliveries, tr("งานในแอปคนขับ"), "/page/returns/driver")}
        {card(tr("✅ ปิดแล้ว"), d.closed, tr("จาก {0} ใบ", d.total), "/page/returns/inspect")}
      </Row>
      {d.overdue.length > 0 && (
        <Card title={tr("ใบส่งคืนเกิน SLA — ตามผู้แทน")}>
          <List dataSource={d.overdue} renderItem={(s: any) => <List.Item><Link href={`/page/returns/supplier?sr=${s.id}`}>{s.no}</Link>&nbsp;· {s.supplierName}{" "}{tr("· ส่งเมื่อ")}{" "}{dateTime(s.sentAt)}</List.Item>} />
        </Card>
      )}
    </div>
  );
}
