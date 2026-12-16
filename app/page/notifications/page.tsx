"use client";
// แจ้งเตือนทั้งหมดของผู้ใช้ (ยังไม่อ่าน / อ่านแล้ว / ทั้งหมด) — เรื่องที่ทำเสร็จในระบบต้นทางแล้วจะหายเอง
import { tr } from "@/app/lib/pif/i18n";
import { ReloadOutlined, SettingOutlined } from "@ant-design/icons";
import { Button, Segmented, Space, Tooltip } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { run, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { NOTIFY_SERVICE, NotifyList, useNotifications } from "@/app/lib/pif/notify-bell";

export default function NotificationsPage() {
  const api = usePif();
  const router = useRouter();
  const [filter, setFilter] = useState<"unread" | "all">("unread");
  const [service, setService] = useState("all");
  const { data, loading, load, mark, readAll } = useNotifications(filter, true);
  const items = (data?.items || []).filter((n) => service === "all" || n.service === service);
  const services = Array.from(new Set((data?.items || []).map((n) => n.service)));
  const failed = Object.entries(data?.sources || {}).filter(([, s]: any) => !s.ok);
  return (
    <div>
      <PageCard
        title={tr("แจ้งเตือน")}
        extra={
          <Space>
            <Button disabled={!data?.unread} onClick={readAll}>{tr("อ่านทั้งหมด")}</Button>
            <Link href="/page/notifications/settings"><Button icon={<SettingOutlined />}>{tr("ตั้งค่า")}</Button></Link>
            <Tooltip title={tr("ดึงจากทุกระบบใหม่ทันที")}><Button icon={<ReloadOutlined spin={loading} />} onClick={async () => { await run(api.notify.post("/notifications/refresh")); load(); }} /></Tooltip>
          </Space>
        }
      >
        <Space wrap>
          <Segmented value={filter} onChange={(v) => setFilter(v as any)} options={[{ value: "unread", label: tr("ยังไม่อ่าน {0}", data?.unread ?? 0) }, { value: "all", label: tr("ทั้งหมด {0}", data?.total ?? 0) }]} />
          <Segmented value={service} onChange={(v) => setService(String(v))} options={[{ value: "all", label: tr("ทุกระบบ") }, ...services.map((s) => ({ value: s, label: NOTIFY_SERVICE[s] || s }))]} />
        </Space>
        <div style={{ color: "#888", marginTop: 8 }}>
          {tr("เห็นตามสิทธิ์ของงาน (+ คนที่กำหนดในหน้าตั้งค่า) · อัปเดตเองเมื่อมีเรื่องใหม่ · ทำเสร็จในระบบแล้วจะหายเอง")}
          {failed.length > 0 && <span style={{ color: "#cf1322" }}> · {tr("ดึงไม่ได้: {0}", failed.map(([s]) => NOTIFY_SERVICE[s] || s).join(", "))}</span>}
        </div>
      </PageCard>
      <PageCard title={null}>
        <NotifyList items={items} onOpen={(n) => { if (!n.read) mark(n.id, true); router.push(n.link); }} onMark={(n, r) => mark(n.id, r)} />
      </PageCard>
    </div>
  );
}
