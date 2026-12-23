"use client";
// ตั้งค่าระบบรถ (VAL-0009 C-02/C-04): ประเภทรถ · ชนิดเอกสาร+จุดเตือน · รายการ/รอบบำรุง (+ แม่แบบตามประเภท/รายคัน) · เช็คลิสต์ก่อนออก · เกณฑ์เตือน
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input, InputNumber, Select, Space, Switch, Table, Tabs } from "antd";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { useFleetSettings } from "@/app/lib/pif/fleet-ui";

const daysText = (a?: number[]) => (a || []).join(",");
const parseDays = (s: string) => s.split(/[,\s]+/).map((x) => Number(x)).filter((x) => Number.isFinite(x) && x >= 0);

// ตารางแก้ได้แบบง่าย: rows + คอลัมน์ที่แก้ได้ + ปุ่มเพิ่ม + บันทึกทั้งชุด
function EditList({ rows, onSave, columns, blank, canEdit, removable }: { rows: any[]; onSave: (rows: any[]) => Promise<any>; columns: { title: string; key: string; type?: "text" | "num" | "bool" | "days"; width?: number; newOnly?: boolean }[]; blank: any; canEdit: boolean; removable?: boolean }) {
  const [list, setList] = useState<any[]>(rows);
  const [busy, setBusy] = useState(false);
  useEffect(() => setList(rows), [rows]);
  const set = (i: number, k: string, v: any) => setList(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <>
      <Table scroll={{ x: "max-content" }} size="small" rowKey={(_, i) => String(i)} pagination={false} dataSource={list}
        columns={[
          ...columns.map((c) => ({
            title: c.title,
            width: c.width,
            render: (_: any, x: any, i: number) => {
              const dis = !canEdit || (c.newOnly && !!x.id);
              if (c.type === "bool") return <Switch size="small" checked={x[c.key] !== false} disabled={!canEdit} onChange={(v) => set(i, c.key, v)} />;
              if (c.type === "num") return <InputNumber size="small" min={0} value={x[c.key]} disabled={dis} onChange={(v) => set(i, c.key, v)} />;
              if (c.type === "days") return <Input size="small" value={typeof x[c.key] === "string" ? x[c.key] : daysText(x[c.key])} disabled={dis} placeholder="30,15,7" onChange={(e) => set(i, c.key, e.target.value)} />;
              return <Input size="small" value={x[c.key]} disabled={dis} onChange={(e) => set(i, c.key, e.target.value)} />;
            },
          })),
          ...(canEdit && removable ? [{ title: "", width: 40, render: (_: any, x: any, i: number) => !x.id && <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => setList(list.filter((_, j) => j !== i))} /> }] : []),
        ]} />
      {canEdit && (
        <Space style={{ marginTop: 8 }}>
          <Button icon={<PlusOutlined />} onClick={() => setList([...list, { ...blank }])}>{tr("เพิ่ม")}</Button>
          <Button type="primary" loading={busy} onClick={async () => { setBusy(true); await onSave(list.map((x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, columns.find((c) => c.key === k)?.type === "days" && typeof v === "string" ? parseDays(v) : v])))); setBusy(false); }}>{tr("บันทึก")}</Button>
        </Space>
      )}
    </>
  );
}

function PlanEditor({ settings, canEdit, onSaved }: { settings: any; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const [scope, setScope] = useState<"type" | "vehicle">("type");
  const [target, setTarget] = useState<string>();
  const vehicles = useLoad<any[]>(() => (api.ready && scope === "vehicle" ? api.fleet.get("/vehicles") : null), [api, scope]);
  const items: any[] = (settings.items || []).filter((i: any) => i.active);
  const existing = (settings.plans || []).filter((p: any) => (scope === "type" ? p.typeId === target : p.vehicleId === target));
  const rows = items.map((it) => {
    const p = existing.find((x: any) => x.itemId === it.id);
    return { itemId: it.id, name: it.name, defKm: it.kmInterval, defMonth: it.monthInterval, use: !!p, kmInterval: p?.kmInterval ?? null, monthInterval: p?.monthInterval ?? null, active: p ? p.active : true };
  });
  const [list, setList] = useState<any[]>(rows);
  useEffect(() => setList(rows), [target, settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i: number, k: string, v: any) => setList(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const save = async () => {
    const plans = list.filter((x) => x.use).map((x) => ({ itemId: x.itemId, kmInterval: x.kmInterval, monthInterval: x.monthInterval, active: x.active }));
    if (await run(api.fleet.put("/settings/maintenance-plans", { [scope === "type" ? "typeId" : "vehicleId"]: target, plans }), tr("บันทึกแผนบำรุงแล้ว"))) onSaved();
  };
  return (
    <Space direction="vertical" style={{ width: "100%" }}>
      <Alert type="info" showIcon message={tr("ลำดับการใช้รอบ: ปรับรายคัน > แม่แบบตามประเภทรถ > ค่าในรายการบำรุง · ปิด \"ใช้\" = ไม่บำรุงรายการนี้กับคัน/ประเภทนี้")} />
      <Space wrap>
        <Select value={scope} onChange={(v) => { setScope(v); setTarget(undefined); }} style={{ width: 160 }} options={[{ value: "type", label: tr("ตามประเภทรถ") }, { value: "vehicle", label: tr("รายคัน") }]} />
        <Select showSearch optionFilterProp="label" placeholder={scope === "type" ? tr("เลือกประเภทรถ") : tr("เลือกรถ")} value={target} onChange={setTarget} style={{ width: 280 }}
          options={scope === "type" ? (settings.types || []).map((t: any) => ({ value: t.id, label: t.name })) : (vehicles.data || []).map((v: any) => ({ value: v.id, label: `${v.name} ${v.registration || ""}` }))} />
      </Space>
      {target && (
        <>
          <Table scroll={{ x: "max-content" }} size="small" rowKey="itemId" pagination={false} dataSource={list}
            columns={[
              { title: tr("กำหนดเอง"), render: (_, x: any, i) => <Switch size="small" checked={x.use} disabled={!canEdit} onChange={(v) => set(i, "use", v)} /> },
              { title: tr("รายการ"), dataIndex: "name" },
              { title: tr("ค่าในรายการ"), render: (_, x: any) => [x.defKm ? tr("{0} กม.", x.defKm.toLocaleString()) : null, x.defMonth ? tr("{0} เดือน", x.defMonth) : null].filter(Boolean).join(" / ") },
              { title: tr("รอบ กม."), render: (_, x: any, i) => <InputNumber size="small" min={0} value={x.kmInterval} disabled={!canEdit || !x.use} onChange={(v) => set(i, "kmInterval", v)} /> },
              { title: tr("รอบเดือน"), render: (_, x: any, i) => <InputNumber size="small" min={0} value={x.monthInterval} disabled={!canEdit || !x.use} onChange={(v) => set(i, "monthInterval", v)} /> },
              { title: tr("ใช้"), render: (_, x: any, i) => <Switch size="small" checked={x.active} disabled={!canEdit || !x.use} onChange={(v) => set(i, "active", v)} /> },
            ]} />
          {canEdit && <Button type="primary" onClick={save}>{tr("บันทึกแผน")}</Button>}
        </>
      )}
    </Space>
  );
}

function Reminders({ value, canEdit, onSaved }: { value: any; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  useEffect(() => form.setFieldsValue({ ...value, licenseDays: daysText(value?.licenseDays) }), [value, form]);
  return (
    <Form form={form} layout="vertical" style={{ maxWidth: 480 }} disabled={!canEdit}
      onFinish={async (v) => { if (await run(api.fleet.put("/settings/reminders", { ...v, licenseDays: parseDays(String(v.licenseDays || "")) }), tr("บันทึกเกณฑ์เตือนแล้ว"))) onSaved(); }}>
      <Form.Item name="maintenanceKm" label={tr("เตือนบำรุงก่อนถึงรอบ (กม.)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
      <Form.Item name="maintenanceDays" label={tr("เตือนบำรุงก่อนถึงรอบ (วัน)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
      <Form.Item name="licenseDays" label={tr("เตือนใบขับขี่ล่วงหน้า (วัน, คั่นด้วย ,)")}><Input placeholder="60,30,7" /></Form.Item>
      <Form.Item name="mileageJumpPerDay" label={tr("เลขไมล์เพิ่มเกินกี่ กม./วัน ถือว่าผิดปกติ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
      <Form.Item name="fuelDeviationPct" label={tr("กม./ลิตร ต่างจากค่าเฉลี่ยเกินกี่ % ให้เตือน")}><InputNumber min={0} max={100} style={{ width: "100%" }} /></Form.Item>
      {canEdit && <Button type="primary" htmlType="submit">{tr("บันทึก")}</Button>}
    </Form>
  );
}

export default function FleetSettingsPage() {
  const api = usePif();
  const { can } = usePerms("fleet");
  const { settings, reload } = useFleetSettings();
  const canEdit = can("settings.manage");
  const put = async (path: string, body: any) => { if (await run(api.fleet.put(`/settings/${path}`, body), tr("บันทึกแล้ว"))) reload(); };
  if (!settings) return <PageCard title={tr("ตั้งค่าระบบรถ")}>{tr("กำลังโหลด…")}</PageCard>;
  return (
    <PageCard title={tr("ตั้งค่าระบบรถ")}>
      {!canEdit && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={tr("ดูได้อย่างเดียว — แก้ได้เฉพาะผู้มีสิทธิ์ตั้งค่า")} />}
      <Tabs items={[
        { key: "types", label: tr("ประเภทรถ"), children: <EditList rows={settings.types} canEdit={canEdit} removable blank={{ name: "", active: true }} onSave={(types) => put("types", { types })} columns={[{ title: tr("ชื่อประเภท"), key: "name" }, { title: tr("ใช้"), key: "active", type: "bool", width: 80 }]} /> },
        {
          key: "docs", label: tr("เอกสาร/การเตือน"),
          children: <EditList rows={settings.documentTypes} canEdit={canEdit} removable blank={{ code: "", name: "", hasExpiry: true, remindDays: "30,7", repeatDays: 7, active: true }} onSave={(documentTypes) => put("document-types", { documentTypes })}
            columns={[{ title: tr("รหัส (อังกฤษ)"), key: "code", newOnly: true, width: 140 }, { title: tr("ชื่อเอกสาร"), key: "name" }, { title: tr("มีวันหมด"), key: "hasExpiry", type: "bool", width: 90 }, { title: tr("เตือนล่วงหน้า (วัน)"), key: "remindDays", type: "days", width: 160 }, { title: tr("เลยแล้วเตือนซ้ำทุก (วัน)"), key: "repeatDays", type: "num", width: 170 }, { title: tr("ใช้"), key: "active", type: "bool", width: 70 }]} />,
        },
        {
          key: "items", label: tr("รายการบำรุง"),
          children: <EditList rows={settings.items} canEdit={canEdit} removable blank={{ name: "", kmInterval: 10000, monthInterval: null, active: true }} onSave={(items) => put("maintenance-items", { items })}
            columns={[{ title: tr("รายการ"), key: "name" }, { title: tr("รอบ กม."), key: "kmInterval", type: "num", width: 130 }, { title: tr("รอบเดือน"), key: "monthInterval", type: "num", width: 120 }, { title: tr("ใช้"), key: "active", type: "bool", width: 70 }]} />,
        },
        { key: "plans", label: tr("รอบตามประเภท/รายคัน"), children: <PlanEditor settings={settings} canEdit={canEdit} onSaved={reload} /> },
        { key: "check", label: tr("เช็คลิสต์ก่อนออก"), children: <EditList rows={settings.checklist} canEdit={canEdit} removable blank={{ name: "", active: true }} onSave={(checklist) => put("checklist", { checklist })} columns={[{ title: tr("รายการตรวจ"), key: "name" }, { title: tr("ใช้"), key: "active", type: "bool", width: 80 }]} /> },
        { key: "rem", label: tr("เกณฑ์เตือน"), children: <Reminders value={settings.reminders} canEdit={canEdit} onSaved={reload} /> },
      ]} />
    </PageCard>
  );
}
