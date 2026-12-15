"use client";
// แจ้งซ่อม: คิวรออนุมัติ / กำลังซ่อม / ประวัติ — กดเพื่ออนุมัติ บันทึกใบซ่อม ปิดงาน
import { tr } from "@/app/lib/pif/i18n";
import { Segmented, Space, Table, Tag } from "antd";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { FleetBell, REPAIR_STATUS, fmtDateTime, fmtNum } from "@/app/lib/pif/fleet-ui";
import { RepairDrawer } from "./repair-drawer";

const FILTERS: Record<string, string | undefined> = { open: "pending,approved,in_repair", pending: "pending", in_repair: "in_repair", closed: "done,rejected,cancelled", all: undefined };

export default function RepairsPage() {
  const api = usePif();
  const [f, setF] = useState("open");
  const list = useLoad<any[]>(() => (api.ready ? api.fleet.get("/repairs", { params: { status: FILTERS[f] } }) : null), [api, f]);
  const [openId, setOpenId] = useState<string>();
  return (
    <div>
      <PageCard title={tr("แจ้งซ่อม / ใบซ่อม")} extra={<FleetBell />}>
        <Segmented value={f} onChange={(v) => setF(String(v))} options={[{ value: "open", label: tr("ยังไม่ปิด") }, { value: "pending", label: tr("รออนุมัติ") }, { value: "in_repair", label: tr("กำลังซ่อม") }, { value: "closed", label: tr("ปิดแล้ว") }, { value: "all", label: tr("ทั้งหมด") }]} />
        <div style={{ color: "#888", marginTop: 8 }}>{tr("แจ้งซ่อมได้จากหน้ารถแต่ละคัน หรือจากการตรวจก่อนออกที่ไม่ผ่าน")}</div>
      </PageCard>
      <PageCard title={tr("{0} ใบ", list.data?.length ?? 0)}>
        <Table rowKey="id" size="small" loading={list.loading} dataSource={list.data || []} onRow={(r: any) => ({ onClick: () => setOpenId(r.id), style: { cursor: "pointer" } })}
          columns={[
            { title: tr("เลขที่"), dataIndex: "no" },
            { title: tr("รถ"), render: (_, r: any) => <Link href={`/page/fleet/vehicles/${r.vehicleId}`} onClick={(e) => e.stopPropagation()}>{r.vehicle?.name} {r.vehicle?.registration}</Link> },
            { title: tr("อาการ"), dataIndex: "symptom", ellipsis: true },
            { title: tr("แจ้งโดย"), render: (_, r: any) => <Space direction="vertical" size={0}>{r.reportedBy}<span style={{ color: "#888" }}>{fmtDateTime(r.reportedAt)}</span></Space> },
            { title: tr("อู่"), dataIndex: "shop" },
            { title: tr("ยอด"), dataIndex: "total", align: "right", render: (x) => fmtNum(x, 2) },
            { title: tr("สถานะ"), dataIndex: "status", render: (s) => <Tag color={REPAIR_STATUS[s]?.color}>{REPAIR_STATUS[s]?.label}</Tag> },
          ]} />
      </PageCard>
      <RepairDrawer id={openId} onClose={(c) => { setOpenId(undefined); if (c) list.reload(); }} />
    </div>
  );
}
