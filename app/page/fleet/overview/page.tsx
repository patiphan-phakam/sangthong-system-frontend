"use client";
// ภาพรวมระบบรถ (VAL-0009): แจ้งเตือนทั้งหมด (เอกสาร/รอบบำรุง/ใบขับขี่/ซ่อม/น้ำมัน) + สถานะรถ + การดึงข้อมูลจากระบบเดิม
import { tr } from "@/app/lib/pif/i18n";
import { SyncOutlined } from "@ant-design/icons";
import { Button, Card, Col, Row, Segmented, Space, Statistic, Typography } from "antd";
import Link from "next/link";
import { useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { ALERT_KIND, AlertList, FleetAlert, FleetBell, fmtDateTime } from "@/app/lib/pif/fleet-ui";

export default function FleetOverviewPage() {
  const api = usePif();
  const { can } = usePerms("fleet");
  const alerts = useLoad<{ count: number; sync: any; alerts: FleetAlert[] }>(() => (api.ready ? api.fleet.get("/alerts") : null), [api]);
  const vehicles = useLoad<any[]>(() => (api.ready ? api.fleet.get("/vehicles", { params: { status: "" } }) : null), [api]);
  const [kind, setKind] = useState("all");
  const [syncing, setSyncing] = useState(false);
  const list = useMemo(() => (alerts.data?.alerts || []).filter((a) => kind === "all" || a.kind === kind), [alerts.data, kind]);
  const count = (s: string) => (vehicles.data || []).filter((v) => v.status === s).length;
  const sync = async () => {
    setSyncing(true);
    const r = await run(api.fleet.post("/sync"), tr("ดึงข้อมูลจากระบบเดิมแล้ว"));
    setSyncing(false);
    if (r) { alerts.reload(); vehicles.reload(); }
  };

  return (
    <div>
      <PageCard
        title={tr("ระบบรถ — ภาพรวม")}
        extra={<Space><FleetBell />{can("vehicle.manage") && <Button icon={<SyncOutlined spin={syncing} />} onClick={sync} disabled={syncing}>{tr("ดึงจากระบบเดิม")}</Button>}</Space>}
      >
        <Row gutter={12}>
          <Col xs={12} md={6}><Card size="small"><Statistic title={tr("รถใช้งาน")} value={count("active")} /></Card></Col>
          <Col xs={12} md={6}><Card size="small"><Statistic title={tr("กำลังซ่อม")} value={count("repair")} valueStyle={{ color: count("repair") ? "#d46b08" : undefined }} /></Card></Col>
          <Col xs={12} md={6}><Card size="small"><Statistic title={tr("พักใช้")} value={count("inactive")} /></Card></Col>
          <Col xs={12} md={6}><Card size="small"><Statistic title={tr("เรื่องที่ต้องดู")} value={alerts.data?.count ?? 0} valueStyle={{ color: alerts.data?.count ? "#cf1322" : undefined }} /></Card></Col>
        </Row>
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
          {tr("ดึงข้อมูลจากระบบเดิม (รถ ไมล์ เติมน้ำมันจากคนขับ บันทึกบำรุงเดิม) อัตโนมัติทุก 5 นาที · ล่าสุด {0} — {1}", fmtDateTime(alerts.data?.sync?.at), alerts.data?.sync?.message || "-")}
        </Typography.Paragraph>
        <Space style={{ marginTop: 8 }} wrap>
          <Link href="/page/fleet/vehicles">{tr("รถทั้งหมด")}</Link>·
          <Link href="/page/fleet/repairs">{tr("แจ้งซ่อม")}</Link>·
          <Link href="/page/fleet/drivers">{tr("คนขับ/ใบขับขี่")}</Link>·
          <Link href="/page/fleet/reports">{tr("รายงาน")}</Link>·
          <Link href="/page/fleet/settings">{tr("ตั้งค่า")}</Link>
        </Space>
      </PageCard>
      <PageCard
        title={tr("แจ้งเตือน")}
        extra={<Segmented value={kind} onChange={(v) => setKind(String(v))} options={[{ value: "all", label: tr("ทั้งหมด") }, ...Object.entries(ALERT_KIND).map(([value, label]) => ({ value, label }))]} />}
      >
        <AlertList alerts={list} />
      </PageCard>
    </div>
  );
}
