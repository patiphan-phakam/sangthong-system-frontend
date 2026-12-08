"use client";
// ภาพรวมงานจัดซื้อ (prototype purchasing/index.html) — ตัวเลขสรุป + งานที่ต้องทำตามบทบาทของผู้ใช้
import { tr } from "@/app/lib/pif/i18n";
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
    if (pr.can("reorder.create_po")) reorderNoPo.slice(0, 15).forEach((r: any) => tasks.push({ text: tr("{0} ถึงจุดสั่งซื้อ ยังไม่มี PO", names[r.proId] || r.proId), href: "/page/purchasing/reorder", tag: tr("สั่งซื้อ"), color: "red" }));
    if (pr.can("po.submit")) by("draft").forEach((p: any) => tasks.push({ text: tr("ร่าง {0} — ส่งอนุมัติ", p.no), href: `/page/purchasing/pos/${p.id}`, tag: tr("ร่าง") }));
    if (pr.can("po.send")) by("approved").forEach((p: any) => tasks.push({ text: tr("{0} อนุมัติแล้ว — ส่งผู้แทน", p.no), href: `/page/purchasing/pos/${p.id}`, tag: tr("ส่ง"), color: "blue" }));
    if (pr.can("po.send")) toReceive.filter((p: any) => p.approvedAt && now.diff(dayjs(p.approvedAt), "day") >= PAUSE_DAYS).forEach((p: any) => tasks.push({ text: tr("{0} อนุมัติมา {1} วัน ของยังไม่ครบ — ตามผู้แทน", p.no, now.diff(dayjs(p.approvedAt), "day")), href: `/page/purchasing/pos/${p.id}`, tag: tr("ตาม"), color: "volcano" }));
    // ระบบยกเลิกยอดค้างอัตโนมัติใน 7 วันที่ผ่านมา (แจ้งสุและพี่แจ็ค — spec ข้อ 4)
    if (pr.can("po.cancel")) d.pos.filter((p: any) => p.closeReason?.includes("ยกเลิกยอดค้างอัตโนมัติ") && p.closedAt && now.diff(dayjs(p.closedAt), "day") <= 7).forEach((p: any) => tasks.push({ text: tr("{0} {1} ({2}) — สินค้ากลับไปคำนวณจุดสั่งซื้อ", p.no, p.closeReason, p.status === "closed" ? tr("ปิดใบ ส่วนที่รับแล้วเก็บไว้") : tr("ยกเลิก")), href: `/page/purchasing/pos/${p.id}`, tag: tr("ยกเลิกอัตโนมัติ"), color: "default" }));
    if (pr.can("deal.submission")) (d.dealSubs || []).forEach((s: any) => tasks.push({ text: tr("ผู้แทน {0} {1}", s.rep?.name || "", s.action === "add" ? tr("เสนอดีลใหม่") : s.action === "edit" ? tr("ขอแก้ดีล") : tr("ขอยกเลิกดีล")), href: "/page/purchasing/deals", tag: tr("ดีล"), color: "purple" }));
  }
  if (pr.can("po.agree")) by("replied").forEach((p: any) => tasks.push({ text: tr("ผู้แทนแก้ {0} กลับมา — ยืนยันหรือแก้กลับ", p.no), href: `/page/purchasing/pos/${p.id}`, tag: tr("ผู้แทน"), color: "purple" }));
  {
    if (pr.can("po.approve")) by("pending_approval").forEach((p: any) => tasks.push({ text: tr("อนุมัติ {0} {1}", p.no, money(p.totals?.total)), href: `/page/purchasing/pos/${p.id}`, tag: tr("อนุมัติ"), color: "orange" }));
    if (pr.can("promo.approve")) (d.promos || []).forEach((p: any) => tasks.push({ text: tr("อนุมัติโปร {0} {1}", p.no, p.name), href: "/page/purchasing/promotions", tag: tr("โปร"), color: "orange" }));
    if (pr.can("receipt.over_approve")) d.pos.filter((p: any) => p.isRetro && p.status === "agreed").forEach((p: any) => tasks.push({ text: tr("รับของไม่มี PO {0} — ตรวจและอนุมัติ", p.no), href: `/page/purchasing/pos/${p.id}`, tag: tr("ไม่มี PO"), color: "volcano" }));
    if (pr.can("receipt.over_approve")) (d.approvals || []).forEach((a: any) => tasks.push({ text: tr("อนุมัติรับไม่ตรง (Invoice {0})", a.payload?.meta?.invoiceNo || "-"), href: "/page/purchasing/approvals", tag: tr("รับไม่ตรง"), color: "orange" }));
  }
  if (pr.can("receipt.receive") && !pr.can("receipt.over_approve")) toReceive.forEach((p: any) => tasks.push({ text: tr("รับสินค้า {0} — {1}", p.no, p.supplier?.name || ""), href: `/page/purchasing/pos/${p.id}`, tag: tr("รับ"), color: "green" }));
  if (fr.can("payment.create")) unpaid.filter((p: any) => dayjs(p.dueDate).diff(now, "day") <= 7).forEach((p: any) => tasks.push({ text: tr("ครบกำหนดจ่าย {0} — Invoice {1} {2}", dayjs(p.dueDate).format("DD/MM"), p.invoiceNo, money(p.remaining)), href: "/page/finance/payables", tag: tr("จ่าย"), color: "gold" }));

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
        <Typography.Title level={3} style={{ margin: 0 }}>{tr("ภาพรวมงานจัดซื้อ")}</Typography.Title>
      </Card>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {stat(tr("🔴 ถึงจุดสั่งซื้อ"), d.reorder.length, tr("{0} รายการยังไม่มี PO ค้างรับ", reorderNoPo.length), "/page/purchasing/reorder", d.reorder.length ? "#cf1322" : undefined)}
        {stat(tr("รออนุมัติ"), by("pending_approval").length, tr("ใบ"), "/page/purchasing/pos?status=pending_approval")}
        {stat(tr("รอรับสินค้า"), toReceive.length, tr("ใบ (ส่งแล้ว / รับบางส่วน)"), "/page/purchasing/pos?status=sent")}
        {stat(tr("ผู้แทนแก้กลับมา"), by("replied").length, tr("ใบ รอเรายืนยันหรือแก้กลับ"), "/page/purchasing/pos?status=replied")}
        {stat(tr("งบเงินสด"), overBudget.length ? `⚠️ ${overBudget.length}` : "✓", overBudget.length ? tr("งบที่ใช้เกินแล้ว") : tr("ทุกงบยังไม่เกิน"), "/page/finance/budgets", overBudget.length ? "#cf1322" : "#389e0d")}
        {stat(tr("เจ้าหนี้ค้างจ่าย"), money(unpaidSum), tr("{0} ใบแจ้งหนี้", unpaid.length), "/page/finance/payables")}
      </Row>
      <Card title={tr("งานที่ต้องทำ ({0})", tasks.length)}>
        {!tasks.length ? (
          <Empty description={tr("ไม่มีงานค้าง")} />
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
