"use client";
// รายงานระบบรถ (VAL-0009 C-13): ต้นทุนต่อคัน · ระยะทางต่อคัน/คนขับ · ถึงรอบ/เลยรอบ · ประวัติซ่อม · อัตราสิ้นเปลือง — ส่งออก CSV (เปิดใน Excel ได้)
import { tr } from "@/app/lib/pif/i18n";
import { DownloadOutlined } from "@ant-design/icons";
import { Button, DatePicker, Space, Table, Tabs, Tag } from "antd";
import dayjs, { Dayjs } from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { useLoad, usePif } from "@/app/lib/pif/api";
import { downloadCsv } from "@/app/lib/pif/cards";
import { PageCard } from "@/app/lib/pif/page-card";
import { ALERT_KIND, LevelTag, REPAIR_STATUS, fmtDateTime, fmtNum } from "@/app/lib/pif/fleet-ui";

const vlink = (id: string | null, name: string) => (id ? <Link href={`/page/fleet/vehicles/${id}`}>{name}</Link> : name);

export default function FleetReportsPage() {
  const api = usePif();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf("month"), dayjs()]);
  const [tab, setTab] = useState("cost");
  const params = { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
  const r = useLoad<any>(() => (api.ready ? api.fleet.get(`/reports/${tab}`, { params: tab === "due" ? undefined : params }) : null), [api, tab, params.from, params.to]);
  const d = r.data;
  const name = `fleet-${tab}-${params.from}_${params.to}.csv`;

  const exportCsv = () => {
    if (!d) return;
    if (tab === "cost") downloadCsv(name, [[tr("รถ"), tr("ทะเบียน"), tr("ประเภท"), tr("น้ำมัน"), tr("ซ่อม"), tr("บำรุง"), tr("เอกสาร/ประกัน"), tr("อุบัติเหตุ/ใบสั่ง"), tr("รวม")], ...d.rows.map((x: any) => [x.name, x.registration, x.type, x.fuel, x.repair, x.maintenance, x.documents, x.incidents, x.total])]);
    if (tab === "distance") downloadCsv(name, [[tr("รถ/คนขับ"), tr("ทะเบียน"), tr("เที่ยว"), tr("กม.")], ...d.byVehicle.map((x: any) => [x.name, x.registration, x.trips, x.km]), [], ...d.byDriver.map((x: any) => [x.name, "", x.trips, x.km])]);
    if (tab === "due") downloadCsv(name, [[tr("ระดับ"), tr("เรื่อง"), tr("รถ"), tr("หัวข้อ"), tr("รายละเอียด")], ...d.rows.map((x: any) => [x.level, ALERT_KIND[x.kind] || x.kind, x.vehicleName, x.title, x.detail])]);
    if (tab === "repairs") downloadCsv(name, [[tr("เลขที่"), tr("รถ"), tr("แจ้งเมื่อ"), tr("อาการ"), tr("อู่"), tr("ยอด"), tr("สถานะ")], ...d.rows.map((x: any) => [x.no, x.vehicle?.name, x.reportedAt, x.symptom, x.shop, x.total, REPAIR_STATUS[x.status]?.label || x.status])]);
    if (tab === "fuel") downloadCsv(name, [[tr("รถ"), tr("ทะเบียน"), tr("ครั้ง"), tr("ลิตร"), tr("ยอดเงิน"), tr("ไม่มีลิตร"), tr("กม./ลิตร")], ...d.rows.map((x: any) => [x.name, x.registration, x.fills, x.liters, x.amount, x.missingLiters, x.kmPerL])]);
  };

  const sumRow = (rows: any[], k: string) => fmtNum(rows.reduce((s, x) => s + Number(x[k] || 0), 0), 2);
  const content: Record<string, React.ReactNode> = {
    cost: d?.rows && (
      <Table rowKey="vehicleId" size="small" dataSource={d.rows} pagination={false}
        summary={(rows) => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={2}><b>{tr("รวม")}</b></Table.Summary.Cell>
            {["fuel", "repair", "maintenance", "documents", "incidents", "total"].map((k, i) => <Table.Summary.Cell key={k} index={i + 2} align="right"><b>{sumRow(rows as any[], k)}</b></Table.Summary.Cell>)}
          </Table.Summary.Row>
        )}
        columns={[
          { title: tr("รถ"), render: (_, x: any) => vlink(x.vehicleId, `${x.name}${x.registration ? ` (${x.registration})` : ""}`) },
          { title: tr("ประเภท"), dataIndex: "type" },
          ...["fuel", "repair", "maintenance", "documents", "incidents"].map((k) => ({ title: ({ fuel: tr("น้ำมัน"), repair: tr("ซ่อม"), maintenance: tr("บำรุง"), documents: tr("เอกสาร/ประกัน"), incidents: tr("อุบัติเหตุ/ใบสั่ง") } as any)[k], dataIndex: k, align: "right" as const, render: (v: any) => fmtNum(v, 2) })),
          { title: tr("รวม"), dataIndex: "total", align: "right", render: (v) => <b>{fmtNum(v, 2)}</b> },
        ]} />
    ),
    distance: d?.byVehicle && (
      <Space direction="vertical" style={{ width: "100%" }}>
        <div style={{ color: "#888" }}>{tr("จากงานคนขับ {0} งาน (ไมล์ออก/กลับ) · ข้าม {1} งานที่ไมล์ไม่ครบหรือผิดปกติ · งานที่มีหลายคนขับแบ่งระยะเท่ากัน", d.trips, d.skipped)}</div>
        <Table rowKey={(x: any) => x.vehicleId || x.name} size="small" dataSource={d.byVehicle} pagination={false} title={() => <b>{tr("ต่อคัน")}</b>}
          columns={[{ title: tr("รถ"), render: (_, x: any) => vlink(x.vehicleId, x.name) }, { title: tr("ทะเบียน"), dataIndex: "registration" }, { title: tr("เที่ยว"), dataIndex: "trips", align: "right" }, { title: tr("กม."), dataIndex: "km", align: "right", render: (v) => fmtNum(v) }]} />
        <Table rowKey={(x: any) => x.userId || x.name} size="small" dataSource={d.byDriver} pagination={false} title={() => <b>{tr("ต่อคนขับ")}</b>}
          columns={[{ title: tr("คนขับ"), dataIndex: "name" }, { title: tr("เที่ยว"), dataIndex: "trips", align: "right" }, { title: tr("กม."), dataIndex: "km", align: "right", render: (v) => fmtNum(v, 1) }]} />
      </Space>
    ),
    due: d?.rows && (
      <Table rowKey={(_, i) => String(i)} size="small" dataSource={d.rows} pagination={false}
        columns={[
          { title: tr("ระดับ"), dataIndex: "level", render: (l) => <LevelTag level={l} /> },
          { title: tr("เรื่อง"), dataIndex: "kind", render: (k) => <Tag>{ALERT_KIND[k] || k}</Tag> },
          { title: tr("รถ/คน"), render: (_, x: any) => vlink(x.vehicleId || null, x.vehicleName || "-") },
          { title: tr("หัวข้อ"), dataIndex: "title" },
          { title: tr("รายละเอียด"), dataIndex: "detail" },
        ]} />
    ),
    repairs: d?.rows && (
      <Table rowKey="id" size="small" dataSource={d.rows} pagination={{ pageSize: 50 }}
        footer={() => <b>{tr("ยอดซ่อมเสร็จรวม {0} บาท", fmtNum(d.total, 2))}</b>}
        columns={[
          { title: tr("เลขที่"), dataIndex: "no" },
          { title: tr("รถ"), render: (_, x: any) => vlink(x.vehicleId, x.vehicle?.name || "-") },
          { title: tr("แจ้งเมื่อ"), dataIndex: "reportedAt", render: fmtDateTime },
          { title: tr("อาการ"), dataIndex: "symptom", ellipsis: true },
          { title: tr("อู่"), dataIndex: "shop" },
          { title: tr("ยอด"), dataIndex: "total", align: "right", render: (v) => fmtNum(v, 2) },
          { title: tr("สถานะ"), dataIndex: "status", render: (s) => <Tag color={REPAIR_STATUS[s]?.color}>{REPAIR_STATUS[s]?.label}</Tag> },
        ]} />
    ),
    fuel: d?.rows && (
      <Table rowKey="vehicleId" size="small" dataSource={d.rows} pagination={false}
        columns={[
          { title: tr("รถ"), render: (_, x: any) => vlink(x.vehicleId, `${x.name}${x.registration ? ` (${x.registration})` : ""}`) },
          { title: tr("ครั้ง"), dataIndex: "fills", align: "right" },
          { title: tr("ลิตร"), dataIndex: "liters", align: "right", render: (v) => fmtNum(v, 2) },
          { title: tr("ยอดเงิน"), dataIndex: "amount", align: "right", render: (v) => fmtNum(v, 2) },
          { title: tr("ไม่มีลิตร"), dataIndex: "missingLiters", align: "right", render: (v) => (v ? <Tag color="orange">{v}</Tag> : 0) },
          { title: tr("กม./ลิตร"), dataIndex: "kmPerL", align: "right", render: (v) => (v === null ? "-" : v) },
        ]} />
    ),
  };

  return (
    <div>
      <PageCard title={tr("รายงานระบบรถ")} extra={<Button icon={<DownloadOutlined />} onClick={exportCsv} disabled={!d}>{tr("ส่งออก CSV")}</Button>}>
        <Space wrap>
          <DatePicker.RangePicker value={range} onChange={(v) => v?.[0] && v?.[1] && setRange([v[0], v[1]])} disabled={tab === "due"} allowClear={false} />
          {tab === "due" && <span style={{ color: "#888" }}>{tr("ณ วันนี้")}</span>}
        </Space>
      </PageCard>
      <PageCard title={null}>
        <Tabs activeKey={tab} onChange={setTab} items={[
          { key: "cost", label: tr("ต้นทุนต่อคัน") },
          { key: "distance", label: tr("ระยะทาง") },
          { key: "due", label: tr("ถึงรอบ/เลยรอบ") },
          { key: "repairs", label: tr("ประวัติซ่อม") },
          { key: "fuel", label: tr("อัตราสิ้นเปลือง") },
        ].map((t) => ({ ...t, children: r.loading ? tr("กำลังโหลด…") : content[t.key] }))} />
      </PageCard>
    </div>
  );
}
