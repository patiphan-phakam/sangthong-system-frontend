"use client";
// รถทั้งหมด: ค้นหา/กรอง + ระดับเตือนต่อคัน + เพิ่มรถ (เขียนกลับตารางรถเดิมให้หน้าขึ้นรถใช้ได้)
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Badge, Button, Input, Segmented, Select, Space, Table, Tag, Tooltip } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { FleetBell, LevelTag, OWNERSHIP, VEHICLE_STATUS, fmtNum, useFleetSettings } from "@/app/lib/pif/fleet-ui";
import { VehicleForm } from "./vehicle-form";

export default function VehiclesPage() {
  const api = usePif();
  const router = useRouter();
  const { can } = usePerms("fleet");
  const { settings } = useFleetSettings();
  const [status, setStatus] = useState("");
  const [typeId, setTypeId] = useState<string>();
  const [q, setQ] = useState("");
  const list = useLoad<any[]>(() => (api.ready ? api.fleet.get("/vehicles", { params: { status: status || undefined, typeId, q: q || undefined } }) : null), [api, status, typeId, q]);
  const [adding, setAdding] = useState(false);

  return (
    <div>
      <PageCard title={tr("รถทั้งหมด")} extra={<Space><FleetBell />{can("vehicle.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>{tr("เพิ่มรถ")}</Button>}</Space>}>
        <Space wrap>
          <Input.Search allowClear placeholder={tr("ชื่อ ทะเบียน ยี่ห้อ รุ่น")} onSearch={setQ} style={{ width: 260 }} />
          <Select allowClear placeholder={tr("ประเภทรถ")} value={typeId} onChange={setTypeId} style={{ width: 220 }} options={(settings?.types || []).map((t: any) => ({ value: t.id, label: t.name }))} />
          <Segmented value={status} onChange={(v) => setStatus(String(v))} options={[{ value: "", label: tr("ยังใช้อยู่") }, { value: "active", label: tr("ใช้งาน") }, { value: "repair", label: tr("ซ่อม") }, { value: "inactive", label: tr("พักใช้") }, { value: "sold", label: tr("ขายแล้ว") }]} />
        </Space>
      </PageCard>
      <PageCard title={tr("{0} คัน", list.data?.length ?? 0)}>
        <Table
          rowKey="id"
          size="small"
          loading={list.loading}
          dataSource={list.data || []}
          pagination={{ pageSize: 50 }}
          onRow={(r: any) => ({ onClick: () => router.push(`/page/fleet/vehicles/${r.id}`), style: { cursor: "pointer" } })}
          columns={[
            { title: tr("รถ"), dataIndex: "name", render: (v, r: any) => <Space direction="vertical" size={0}><b>{v}</b><span style={{ color: "#888" }}>{[r.registration, r.brand, r.model].filter(Boolean).join(" · ")}</span></Space> },
            { title: tr("ประเภท"), render: (_, r: any) => <Space size={2} wrap>{r.type?.name && <Tag>{r.type.name}</Tag>}{r.ownership !== "own" && <Tag color="purple">{OWNERSHIP[r.ownership]}</Tag>}</Space> },
            { title: tr("เลขไมล์"), dataIndex: "mileage", align: "right", render: (v) => fmtNum(v) },
            { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={VEHICLE_STATUS[v]?.color}>{VEHICLE_STATUS[v]?.label || v}</Tag> },
            {
              title: tr("แจ้งเตือน"),
              render: (_, r: any) =>
                r.alertCount ? (
                  <Tooltip title={<div>{r.alerts.map((a: any, i: number) => <div key={i}>{a.title} — {a.detail}</div>)}</div>}>
                    <Space size={4}><LevelTag level={r.alertLevel} /><Badge count={r.alertCount} color="#999" /></Space>
                  </Tooltip>
                ) : <LevelTag level="ok" />,
            },
            { title: tr("ระบบเดิม"), render: (_, r: any) => (r.syncError ? <Tooltip title={r.syncError}><Tag color="red">{tr("เขียนกลับไม่สำเร็จ")}</Tag></Tooltip> : r.coreCarId ? <Tag color="green">{tr("เชื่อมแล้ว")}</Tag> : <Tag>{tr("ยังไม่เชื่อม")}</Tag>) },
          ]}
        />
      </PageCard>
      <VehicleForm open={adding} onClose={() => setAdding(false)} onSaved={(v) => { setAdding(false); router.push(`/page/fleet/vehicles/${v.id}`); }} />
    </div>
  );
}
