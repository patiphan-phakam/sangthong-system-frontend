"use client";
// ส่วนที่ใช้ร่วมกันของหน้าระบบรถ (service fleet — /svc/fleet)
import { tr } from "@/app/lib/pif/i18n";
import { BellOutlined, FilePdfOutlined, LoadingOutlined, PaperClipOutlined } from "@ant-design/icons";
import { Badge, Button, Empty, List, message, Popover, Space, Tag } from "antd";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { run, usePif } from "./api";
import { AuthImage } from "./returns-ui";

export const VEHICLE_STATUS: Record<string, { label: string; color: string }> = {
  active: { label: tr("ใช้งาน"), color: "green" },
  repair: { label: tr("ซ่อม"), color: "orange" },
  inactive: { label: tr("พักใช้"), color: "default" },
  sold: { label: tr("ขายแล้ว"), color: "default" },
};
export const OWNERSHIP: Record<string, string> = { own: tr("รถบริษัท"), rent: tr("รถเช่า"), partner: tr("รถร่วม") };
export const LEVEL: Record<string, { label: string; color: string }> = {
  overdue: { label: tr("เลยกำหนด"), color: "red" },
  due: { label: tr("ถึงกำหนด"), color: "volcano" },
  soon: { label: tr("ใกล้ถึง"), color: "gold" },
  info: { label: tr("แจ้งให้ทราบ"), color: "blue" },
  ok: { label: tr("ปกติ"), color: "green" },
};
export const REPAIR_STATUS: Record<string, { label: string; color: string }> = {
  pending: { label: tr("รออนุมัติ"), color: "gold" },
  approved: { label: tr("อนุมัติแล้ว"), color: "blue" },
  rejected: { label: tr("ไม่อนุมัติ"), color: "default" },
  in_repair: { label: tr("กำลังซ่อม"), color: "orange" },
  done: { label: tr("ซ่อมเสร็จ"), color: "green" },
  cancelled: { label: tr("ยกเลิก"), color: "default" },
};
export const ALERT_KIND: Record<string, string> = { document: tr("เอกสาร"), maintenance: tr("บำรุง"), license: tr("ใบขับขี่"), repair: tr("ซ่อม"), fuel: tr("น้ำมัน"), sync: tr("ระบบเดิม") };
export const INCIDENT_KIND: Record<string, string> = { accident: tr("อุบัติเหตุ"), ticket: tr("ใบสั่ง"), damage: tr("ความเสียหาย") };

export const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" }) : "-");
export const fmtDateTime = (s?: string | null) => (s ? new Date(s).toLocaleString("th-TH", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "-");
export const fmtNum = (v: any, d = 0) => (v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("th-TH", { minimumFractionDigits: d, maximumFractionDigits: d }));
export const todayTh = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

export function LevelTag({ level }: { level: string }) {
  const l = LEVEL[level] || LEVEL.info;
  return <Tag color={l.color}>{l.label}</Tag>;
}

export interface FleetAlert { kind: string; level: string; vehicleId?: string; vehicleName?: string; title: string; detail: string; ref?: string }

export function AlertList({ alerts, showVehicle = true, empty = tr("ไม่มีเรื่องที่ต้องเตือน") }: { alerts?: FleetAlert[]; showVehicle?: boolean; empty?: string }) {
  if (!alerts?.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} />;
  return (
    <List
      size="small"
      dataSource={alerts}
      renderItem={(a) => (
        <List.Item>
          <Space wrap size={6}>
            <LevelTag level={a.level} />
            <Tag>{ALERT_KIND[a.kind] || a.kind}</Tag>
            {showVehicle && a.vehicleId && <Link href={`/page/fleet/vehicles/${a.vehicleId}`}>{a.vehicleName}</Link>}
            <b>{a.title}</b>
            <span style={{ color: "#666" }}>{a.detail}</span>
          </Space>
        </List.Item>
      )}
    />
  );
}

// กระดิ่งแจ้งเตือนรถ (C-12: แจ้งเตือนในระบบ) — โหลดทุก 5 นาที
export function FleetBell() {
  const api = usePif();
  const [data, setData] = useState<{ count: number; alerts: FleetAlert[] }>();
  useEffect(() => {
    if (!api.ready) return;
    const load = () => api.fleet.get("/alerts").then((r) => setData(r.data)).catch(() => undefined);
    load();
    const t = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [api]);
  const urgent = (data?.alerts || []).filter((a) => a.level !== "info");
  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      title={<Space>{tr("แจ้งเตือนรถ")}<Link href="/page/fleet/overview">{tr("ดูทั้งหมด")}</Link></Space>}
      content={<div style={{ width: 460, maxHeight: 420, overflow: "auto" }}><AlertList alerts={urgent.slice(0, 15)} /></div>}
    >
      <Badge count={data?.count || 0} size="small" overflowCount={99}>
        <Button shape="circle" icon={<BellOutlined />} aria-label={tr("แจ้งเตือนรถ")} />
      </Badge>
    </Popover>
  );
}

// ไฟล์แนบของระบบรถ (อัปโหลดเข้า fleet /files)
export function FleetFiles({ ids, size = 56 }: { ids?: string[]; size?: number }) {
  const api = usePif();
  if (!ids?.length) return null;
  return (
    <Space size={4} wrap>
      {ids.map((id) => (
        <span key={id} onClick={async (e) => {
          // PDF แสดงเป็นปุ่ม: ลองโหลดแล้วเปิดแท็บใหม่ถ้าไม่ใช่รูป
          const t = e.target as HTMLElement;
          if (t.tagName === "IMG") return;
          try {
            const r = await api.fleet.get(`/files/${id}`, { responseType: "blob" });
            if (r.data.type === "application/pdf") window.open(URL.createObjectURL(r.data), "_blank");
          } catch { /* ไม่มีไฟล์ */ }
        }}>
          <AuthImage id={id} size={size} service="fleet" />
        </span>
      ))}
    </Space>
  );
}

export function FleetUpload({ value = [], onChange, label = tr("แนบรูป / PDF") }: { value?: string[]; onChange?: (ids: string[]) => void; label?: string }) {
  const api = usePif();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const got: string[] = [];
    for (const f of Array.from(files).slice(0, 10)) {
      const fd = new FormData();
      fd.append("file", f);
      try {
        const r = await api.fleet.post("/files", fd, { headers: { "Content-Type": "multipart/form-data" } });
        got.push(r.data.id);
        setNames((x) => ({ ...x, [r.data.id]: f.name }));
      } catch (e: any) {
        message.error(e?.response?.data?.message || tr("อัปโหลดไม่ได้"));
      }
    }
    onChange?.([...value, ...got].slice(0, 20));
    setBusy(false);
    if (ref.current) ref.current.value = "";
  };
  return (
    <Space direction="vertical" size={4}>
      <input ref={ref} type="file" accept="image/*,application/pdf" capture={undefined} multiple style={{ display: "none" }} onChange={(e) => pick(e.target.files)} />
      <Button icon={busy ? <LoadingOutlined /> : <PaperClipOutlined />} onClick={() => ref.current?.click()} disabled={busy}>{label}</Button>
      {!!value.length && (
        <Space size={4} wrap>
          {value.map((id) => (
            <Tag key={id} closable icon={names[id]?.toLowerCase().endsWith(".pdf") ? <FilePdfOutlined /> : <PaperClipOutlined />} onClose={() => onChange?.(value.filter((x) => x !== id))}>
              {names[id] || tr("ไฟล์")}
            </Tag>
          ))}
        </Space>
      )}
    </Space>
  );
}

export function useFleetSettings() {
  const api = usePif();
  const [s, setS] = useState<any>();
  const reload = async () => setS(await run(api.fleet.get("/settings")));
  useEffect(() => {
    if (api.ready) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);
  return { settings: s, reload };
}
