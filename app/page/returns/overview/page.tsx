"use client";
// ภาพรวมงานคืนสินค้าและ CN (spec §24) — การ์ด + เกิน SLA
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
      <Card style={{ marginBottom: 12 }}><Typography.Title level={3} style={{ margin: 0 }}>ภาพรวมงานคืนสินค้าและ CN</Typography.Title></Card>
      {d.staleInspect > 0 && <Alert style={{ marginBottom: 12 }} type="warning" showIcon message={`มี ${d.staleInspect} บรรทัด ถึงคลังแล้วรอตรวจนานเกินกำหนด`} />}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {card("🔴 รับคืนวันนี้", d.today, "ใบรับคืน", "/page/returns/inspect?view=all")}
        {card("🟡 รอตรวจ / รอระบุรายการ", d.toInspect + d.needItems, `${d.needItems} บรรทัดยังไม่ระบุรายการ`, "/page/returns/inspect")}
        {card("⏳ รอพี่แจ็คอนุมัติ", d.pendingApproval, "กลับสต๊อก / ตัดทิ้ง", "/page/returns/inspect")}
        {card("🟠 รอส่งบริษัท", d.waitSupplier, "บรรทัด", "/page/returns/supplier")}
        {card("🔵 อยู่กับบริษัท", d.atSupplier, "ใบส่งคืน รอผล", "/page/returns/supplier")}
        {card("⚠️ เกิน SLA", d.overdue.length, "ใบที่ผู้แทนยังไม่ตอบ", "/page/returns/supplier", true)}
        {card("🟤 CN รอตรวจ / อนุมัติ", d.cnPendingCheck + d.cnPendingApproval, `รอตรวจ ${d.cnPendingCheck} · รอพี่แจ็ค ${d.cnPendingApproval}`, "/page/returns/credits")}
        {card("🟢 รอของชดเชยจากบริษัท", d.waitGoods, "ใบส่งคืน", "/page/returns/supplier")}
        {card("👥 รอลูกค้าเลือก", d.waitCustomerChoice, "บริษัทไม่อนุมัติ", "/page/returns/inspect")}
        {card("🚚 รอส่งคืนลูกค้า", d.deliveries, "งานในแอปคนขับ", "/page/returns/driver")}
        {card("✅ ปิดแล้ว", d.closed, `จาก ${d.total} ใบ`, "/page/returns/inspect")}
      </Row>
      {d.overdue.length > 0 && (
        <Card title="ใบส่งคืนเกิน SLA — ตามผู้แทน">
          <List dataSource={d.overdue} renderItem={(s: any) => <List.Item><Link href={`/page/returns/supplier?sr=${s.id}`}>{s.no}</Link>&nbsp;· {s.supplierName} · ส่งเมื่อ {dateTime(s.sentAt)}</List.Item>} />
        </Card>
      )}
    </div>
  );
}
