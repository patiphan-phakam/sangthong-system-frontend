"use client";
// ภาพรวมงานจัดซื้อ (prototype purchasing/index.html) — ตัวเลขสรุป + งานที่ต้องทำตามบทบาทของผู้ใช้
import { Card, Col, Empty, List, Row, Spin, Statistic, Tag, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePif, usePerms } from "@/app/lib/pif/api";
import { money } from "@/app/lib/pif/labels";
import { useProductNames } from "@/app/lib/pif/pickers";

const PAUSE_DAYS = 3;

export default function OverviewPage() {
  const api = usePif();
  const pr = usePerms("purchasing");
  const fr = usePerms("finance");
  const [d, setD] = useState<any>(null);

  useEffect(() => {
    if (!api.ready) return;
    const get = (p: Promise<any>) => p.then((r) => r.data).catch(() => null);
    Promise.all([
      get(api.purchasing.get("/pos")),
      get(api.purchasing.get("/reorder", { params: { alertOnly: 1 } })),
      get(api.purchasing.get("/receipt-approvals")),
      get(api.purchasing.get("/deal-submissions")),
      get(api.finance.get("/payables")),
      get(api.finance.get("/budgets/usage")),
      get(api.purchasing.get("/promotions", { params: { status: "pending" } })),
    ]).then(([pos, reorder, approvals, dealSubs, payables, budgets, promos]) => setD({ pos: pos || [], reorder: reorder?.rows || [], approvals, dealSubs, payables, budgets, promos: promos || [] }));
  }, [api]);
  const names = useProductNames((d?.reorder || []).map((r: any) => r.proId));

  if (!d) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  const by = (s: string) => d.pos.filter((p: any) => p.status === s);
  const toReceive = d.pos.filter((p: any) => ["sent", "agreed", "partially_received"].includes(p.status));
  const reorderNoPo = d.reorder.filter((r: any) => !r.onOrder);
  const unpaid = d.payables || [];
  const unpaidSum = unpaid.reduce((s: number, p: any) => s + Number(p.remaining || 0), 0);
  const overBudget = (d.budgets || []).filter((b: any) => b.over);
  const now = dayjs();

  const tasks: { text: string; href: string; tag?: string; color?: string }[] = [];
  {
    if (pr.can("reorder.create_po")) reorderNoPo.slice(0, 15).forEach((r: any) => tasks.push({ text: `${names[r.proId] || r.proId} ถึงจุดสั่งซื้อ ยังไม่มี PO`, href: "/page/purchasing/reorder", tag: "สั่งซื้อ", color: "red" }));
    if (pr.can("po.submit")) by("draft").forEach((p: any) => tasks.push({ text: `ร่าง ${p.no} — ส่งอนุมัติ`, href: `/page/purchasing/pos/${p.id}`, tag: "ร่าง" }));
    if (pr.can("po.send")) by("approved").forEach((p: any) => tasks.push({ text: `${p.no} อนุมัติแล้ว — ส่งผู้แทน`, href: `/page/purchasing/pos/${p.id}`, tag: "ส่ง", color: "blue" }));
    if (pr.can("po.send")) toReceive.filter((p: any) => p.approvedAt && now.diff(dayjs(p.approvedAt), "day") >= PAUSE_DAYS).forEach((p: any) => tasks.push({ text: `${p.no} อนุมัติมา ${now.diff(dayjs(p.approvedAt), "day")} วัน ของยังไม่ครบ — ตามผู้แทน`, href: `/page/purchasing/pos/${p.id}`, tag: "ตาม", color: "volcano" }));
    // ระบบยกเลิกยอดค้างอัตโนมัติใน 7 วันที่ผ่านมา (แจ้งสุและพี่แจ็ค — spec ข้อ 4)
    if (pr.can("po.cancel")) d.pos.filter((p: any) => p.closeReason?.includes("ยกเลิกยอดค้างอัตโนมัติ") && p.closedAt && now.diff(dayjs(p.closedAt), "day") <= 7).forEach((p: any) => tasks.push({ text: `${p.no} ${p.closeReason} (${p.status === "closed" ? "ปิดใบ ส่วนที่รับแล้วเก็บไว้" : "ยกเลิก"}) — สินค้ากลับไปคำนวณจุดสั่งซื้อ`, href: `/page/purchasing/pos/${p.id}`, tag: "ยกเลิกอัตโนมัติ", color: "default" }));
    if (pr.can("deal.submission")) (d.dealSubs || []).forEach((s: any) => tasks.push({ text: `ผู้แทน ${s.rep?.name || ""} ${s.action === "add" ? "เสนอดีลใหม่" : s.action === "edit" ? "ขอแก้ดีล" : "ขอยกเลิกดีล"}`, href: "/page/purchasing/deals", tag: "ดีล", color: "purple" }));
  }
  if (pr.can("po.agree")) by("replied").forEach((p: any) => tasks.push({ text: `ผู้แทนแก้ ${p.no} กลับมา — ยืนยันหรือแก้กลับ`, href: `/page/purchasing/pos/${p.id}`, tag: "ผู้แทน", color: "purple" }));
  {
    if (pr.can("po.approve")) by("pending_approval").forEach((p: any) => tasks.push({ text: `อนุมัติ ${p.no} ${money(p.totals?.total)}`, href: `/page/purchasing/pos/${p.id}`, tag: "อนุมัติ", color: "orange" }));
    if (pr.can("promo.approve")) (d.promos || []).forEach((p: any) => tasks.push({ text: `อนุมัติโปร ${p.no} ${p.name}`, href: "/page/purchasing/promotions", tag: "โปร", color: "orange" }));
    if (pr.can("receipt.over_approve")) d.pos.filter((p: any) => p.isRetro && p.status === "agreed").forEach((p: any) => tasks.push({ text: `รับของไม่มี PO ${p.no} — ตรวจและอนุมัติ`, href: `/page/purchasing/pos/${p.id}`, tag: "ไม่มี PO", color: "volcano" }));
    if (pr.can("receipt.over_approve")) (d.approvals || []).forEach((a: any) => tasks.push({ text: `อนุมัติรับไม่ตรง (Invoice ${a.payload?.meta?.invoiceNo || "-"})`, href: "/page/purchasing/approvals", tag: "รับไม่ตรง", color: "orange" }));
  }
  if (pr.can("receipt.receive") && !pr.can("receipt.over_approve")) toReceive.forEach((p: any) => tasks.push({ text: `รับสินค้า ${p.no} — ${p.supplier?.name || ""}`, href: `/page/purchasing/pos/${p.id}`, tag: "รับ", color: "green" }));
  if (fr.can("payment.create")) unpaid.filter((p: any) => dayjs(p.dueDate).diff(now, "day") <= 7).forEach((p: any) => tasks.push({ text: `ครบกำหนดจ่าย ${dayjs(p.dueDate).format("DD/MM")} — Invoice ${p.invoiceNo} ${money(p.remaining)}`, href: "/page/finance/payables", tag: "จ่าย", color: "gold" }));

  const stat = (title: string, value: any, sub: string, href: string, color?: string) => (
    <Col xs={12} md={8} xl={4}>
      <Link href={href}>
        <Card hoverable size="small">
          <Statistic title={title} value={value} valueStyle={color ? { color } : undefined} />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{sub}</Typography.Text>
        </Card>
      </Link>
    </Col>
  );

  return (
    <div>
      <Card style={{ marginBottom: 12 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>ภาพรวมงานจัดซื้อ</Typography.Title>
      </Card>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {stat("🔴 ถึงจุดสั่งซื้อ", d.reorder.length, `${reorderNoPo.length} รายการยังไม่มี PO ค้างรับ`, "/page/purchasing/reorder", d.reorder.length ? "#cf1322" : undefined)}
        {stat("รออนุมัติ", by("pending_approval").length, "ใบ", "/page/purchasing/pos?status=pending_approval")}
        {stat("รอรับสินค้า", toReceive.length, "ใบ (ส่งแล้ว / รับบางส่วน)", "/page/purchasing/pos?status=sent")}
        {stat("ผู้แทนแก้กลับมา", by("replied").length, "ใบ รอเรายืนยันหรือแก้กลับ", "/page/purchasing/pos?status=replied")}
        {stat("งบเงินสด", overBudget.length ? `⚠️ ${overBudget.length}` : "✓", overBudget.length ? "งบที่ใช้เกินแล้ว" : "ทุกงบยังไม่เกิน", "/page/finance/budgets", overBudget.length ? "#cf1322" : "#389e0d")}
        {stat("เจ้าหนี้ค้างจ่าย", money(unpaidSum), `${unpaid.length} ใบแจ้งหนี้`, "/page/finance/payables")}
      </Row>
      <Card title={`งานที่ต้องทำ (${tasks.length})`}>
        {!tasks.length ? (
          <Empty description="ไม่มีงานค้าง" />
        ) : (
          <List
            dataSource={tasks}
            renderItem={(t) => (
              <List.Item>
                <Link href={t.href}>
                  {t.tag && <Tag color={t.color}>{t.tag}</Tag>}
                  {t.text}
                </Link>
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}
