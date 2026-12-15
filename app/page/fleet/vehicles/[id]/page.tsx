"use client";
// รายละเอียดรถ 1 คัน (VAL-0009): ข้อมูล · เอกสาร/วันหมด · รอบบำรุง · ซ่อม · น้ำมัน · ไมล์ · ตรวจก่อนออก · อุบัติเหตุ/ใบสั่ง
import { tr } from "@/app/lib/pif/i18n";
import { EditOutlined, PlusOutlined, ToolOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Col, DatePicker, Descriptions, Form, Input, InputNumber, Modal, Row, Select, Space, Switch, Table, Tabs, Tag } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { AlertList, FleetBell, FleetFiles, FleetUpload, INCIDENT_KIND, LevelTag, OWNERSHIP, REPAIR_STATUS, VEHICLE_STATUS, fmtDate, fmtDateTime, fmtNum, todayTh, useFleetSettings } from "@/app/lib/pif/fleet-ui";
import { VehicleForm } from "../vehicle-form";
import { RepairDrawer } from "../../repairs/repair-drawer";

// ส่งฟอร์ม — ถ้าไมล์ผิดปกติ ถามยืนยันแล้วส่งซ้ำพร้อม confirm
async function sendWithConfirm(send: (confirm: boolean) => Promise<any>) {
  try {
    return (await send(false)).data;
  } catch (e: any) {
    const m: string = e?.response?.data?.message || "";
    if (m.includes("เลขไมล์ผิดปกติ")) {
      const ok = await new Promise<boolean>((res) => Modal.confirm({ title: tr("เลขไมล์ผิดปกติ"), content: m, okText: tr("ยืนยัน บันทึก"), cancelText: tr("กลับไปแก้"), onOk: () => res(true), onCancel: () => res(false) }));
      if (ok) return run(send(true));
      return undefined;
    }
    return run(Promise.reject(e));
  }
}

export default function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const api = usePif();
  const { can } = usePerms("fleet");
  const { settings } = useFleetSettings();
  const d = useLoad<any>(() => (api.ready ? api.fleet.get(`/vehicles/${id}`) : null), [api, id]);
  const [modal, setModal] = useState<string>();
  const [repairId, setRepairId] = useState<string>();
  const v = d.data?.vehicle;
  const close = (changed?: any) => { setModal(undefined); if (changed) d.reload(); };
  if (!v) return <PageCard title={tr("รถ")}>{d.loading ? tr("กำลังโหลด…") : tr("ไม่พบรถ")}</PageCard>;
  const docTypes: any[] = settings?.documentTypes || [];
  const docName = (c: string) => docTypes.find((t) => t.code === c)?.name || c;
  const currentDocs = (d.data.documents || []).filter((x: any) => !x.replacedBy);

  return (
    <div>
      <PageCard
        title={<Space><Link href="/page/fleet/vehicles">{tr("รถทั้งหมด")}</Link>/<span>{v.name}</span><Tag color={VEHICLE_STATUS[v.status]?.color}>{VEHICLE_STATUS[v.status]?.label}</Tag></Space>}
        extra={
          <Space wrap>
            <FleetBell />
            {can("repair.request") && <Button icon={<ToolOutlined />} onClick={() => setModal("repair")}>{tr("แจ้งซ่อม")}</Button>}
            {can("vehicle.manage") && <Button icon={<EditOutlined />} onClick={() => setModal("edit")}>{tr("แก้ข้อมูลรถ")}</Button>}
          </Space>
        }
      >
        {v.syncError && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("เขียนข้อมูลกลับระบบเดิมไม่สำเร็จ: {0}", v.syncError)} />}
        {v.status === "repair" && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={tr("รถอยู่ระหว่างซ่อม — หน้าขึ้นรถจะเลือกคันนี้ไม่ได้จนกว่าจะปิดงานซ่อม")} />}
        <Descriptions size="small" column={{ xs: 1, md: 3 }} bordered>
          <Descriptions.Item label={tr("ทะเบียน")}>{v.registration || "-"}</Descriptions.Item>
          <Descriptions.Item label={tr("ประเภท")}>{v.type?.name || "-"} · {OWNERSHIP[v.ownership]}</Descriptions.Item>
          <Descriptions.Item label={tr("เลขไมล์")}><b>{fmtNum(v.mileage)}</b> <span style={{ color: "#888" }}>({fmtDateTime(v.mileageAt)})</span></Descriptions.Item>
          <Descriptions.Item label={tr("ยี่ห้อ / รุ่น / ปี")}>{[v.brand, v.model, v.year].filter(Boolean).join(" · ") || "-"}</Descriptions.Item>
          <Descriptions.Item label={tr("เลขตัวถัง / เครื่อง")}>{[v.chassisNo, v.engineNo].filter(Boolean).join(" / ") || "-"}</Descriptions.Item>
          <Descriptions.Item label={tr("น้ำมัน / บรรทุก")}>{[v.fuelType, v.payloadKg ? tr("{0} กก.", fmtNum(v.payloadKg)) : null, v.crateCapacity ? tr("{0} ลัง", v.crateCapacity) : null].filter(Boolean).join(" · ") || "-"}</Descriptions.Item>
          <Descriptions.Item label={tr("วันที่ได้รถ / ราคา")}>{fmtDate(v.acquiredAt)} · {v.purchasePrice ? fmtNum(v.purchasePrice, 2) : "-"}</Descriptions.Item>
          <Descriptions.Item label={tr("หมายเหตุ")} span={2}>{v.note || "-"}</Descriptions.Item>
        </Descriptions>
        <div style={{ marginTop: 8 }}><FleetFiles ids={v.photoFileIds} size={72} /></div>
      </PageCard>

      <PageCard title={tr("เรื่องที่ต้องดูของคันนี้")}><AlertList alerts={d.data.alerts} showVehicle={false} /></PageCard>

      <PageCard title={tr("ประวัติและบันทึก")}>
        <Tabs
          items={[
            {
              key: "docs",
              label: tr("เอกสาร ({0})", currentDocs.length),
              children: (
                <>
                  {can("document.manage") && <Button icon={<PlusOutlined />} style={{ marginBottom: 8 }} onClick={() => setModal("doc")}>{tr("บันทึกเอกสาร / ต่ออายุ")}</Button>}
                  <Table rowKey="id" size="small" dataSource={d.data.documents} pagination={false}
                    columns={[
                      { title: tr("เอกสาร"), dataIndex: "typeCode", render: (c, r: any) => <Space>{docName(c)}{r.replacedBy && <Tag>{tr("ฉบับเก่า")}</Tag>}</Space> },
                      { title: tr("เลขที่ / บริษัท"), render: (_, r: any) => [r.docNo, r.provider, r.coverClass].filter(Boolean).join(" · ") || "-" },
                      { title: tr("เริ่ม"), dataIndex: "startDate", render: fmtDate },
                      { title: tr("หมดอายุ"), dataIndex: "expiryDate", render: fmtDate },
                      { title: tr("เบี้ย/ค่าธรรมเนียม"), dataIndex: "premium", align: "right", render: (x) => fmtNum(x, 2) },
                      { title: tr("ไฟล์"), dataIndex: "fileIds", render: (ids) => <FleetFiles ids={ids} size={40} /> },
                      { title: tr("หมายเหตุ"), dataIndex: "note" },
                    ]} />
                </>
              ),
            },
            {
              key: "maint",
              label: tr("รอบบำรุง"),
              children: (
                <>
                  {can("maintenance.record") && <Button icon={<PlusOutlined />} style={{ marginBottom: 8 }} onClick={() => setModal("maint")}>{tr("บันทึกบำรุง")}</Button>}
                  <Table rowKey="itemId" size="small" pagination={false} dataSource={d.data.maintenance.due}
                    columns={[
                      { title: tr("รายการ"), dataIndex: "name", render: (x, r: any) => <Space>{x}{r.scope === "vehicle" && <Tag color="purple">{tr("ปรับรายคัน")}</Tag>}{r.scope === "type" && <Tag>{tr("ตามประเภท")}</Tag>}</Space> },
                      { title: tr("รอบ"), render: (_, r: any) => [r.kmInterval ? tr("{0} กม.", fmtNum(r.kmInterval)) : null, r.monthInterval ? tr("{0} เดือน", r.monthInterval) : null].filter(Boolean).join(tr(" หรือ ")) },
                      { title: tr("ทำล่าสุด"), render: (_, r: any) => (r.lastDoneAt ? `${fmtDate(r.lastDoneAt)}${r.lastMileage !== null ? ` · ${fmtNum(r.lastMileage)} กม.` : ""}` : tr("ยังไม่มีบันทึก")) },
                      { title: tr("ครบรอบ"), render: (_, r: any) => [r.dueKm !== null ? tr("{0} กม.", fmtNum(r.dueKm)) : null, r.dueDate ? fmtDate(r.dueDate) : null].filter(Boolean).join(" / ") },
                      { title: tr("เหลือ"), render: (_, r: any) => [r.kmLeft !== null ? tr("{0} กม.", fmtNum(r.kmLeft)) : null, r.daysLeft !== null ? tr("{0} วัน", r.daysLeft) : null].filter(Boolean).join(" / ") },
                      { title: tr("สถานะ"), dataIndex: "level", render: (l) => <LevelTag level={l} /> },
                    ]} />
                  <h4 style={{ marginTop: 16 }}>{tr("ประวัติบำรุง")}</h4>
                  <Table rowKey="id" size="small" dataSource={d.data.maintenance.records} pagination={{ pageSize: 10 }}
                    columns={[
                      { title: tr("วันที่"), dataIndex: "doneAt", render: fmtDate },
                      { title: tr("รายการ"), dataIndex: "itemName" },
                      { title: tr("ไมล์"), dataIndex: "mileage", align: "right", render: (x) => fmtNum(x) },
                      { title: tr("ค่าใช้จ่าย"), dataIndex: "cost", align: "right", render: (x) => fmtNum(x, 2) },
                      { title: tr("อู่/ร้าน"), dataIndex: "shop" },
                      { title: tr("หมายเหตุ"), dataIndex: "note" },
                      { title: tr("โดย"), dataIndex: "createdBy" },
                    ]} />
                </>
              ),
            },
            {
              key: "repair",
              label: tr("ซ่อม ({0})", d.data.repairs.length),
              children: (
                <Table rowKey="id" size="small" dataSource={d.data.repairs} pagination={{ pageSize: 10 }} onRow={(r: any) => ({ onClick: () => setRepairId(r.id), style: { cursor: "pointer" } })}
                  columns={[
                    { title: tr("เลขที่"), dataIndex: "no" },
                    { title: tr("แจ้งเมื่อ"), dataIndex: "reportedAt", render: fmtDateTime },
                    { title: tr("อาการ"), dataIndex: "symptom", ellipsis: true },
                    { title: tr("อู่"), dataIndex: "shop" },
                    { title: tr("ยอด"), dataIndex: "total", align: "right", render: (x) => fmtNum(x, 2) },
                    { title: tr("สถานะ"), dataIndex: "status", render: (s) => <Tag color={REPAIR_STATUS[s]?.color}>{REPAIR_STATUS[s]?.label}</Tag> },
                  ]} />
              ),
            },
            {
              key: "fuel",
              label: tr("น้ำมัน"),
              children: (
                <>
                  {can("fuel.record") && <Button icon={<PlusOutlined />} style={{ marginBottom: 8 }} onClick={() => setModal("fuel")}>{tr("บันทึกเติมน้ำมัน")}</Button>}
                  {d.data.efficiency.length > 0 && (
                    <Alert style={{ marginBottom: 8 }} type="info" message={tr("อัตราสิ้นเปลืองล่าสุด {0} กม./ลิตร · เฉลี่ย {1} กม./ลิตร ({2} ช่วง)", d.data.efficiency[d.data.efficiency.length - 1].kmPerL, (d.data.efficiency.reduce((s: number, e: any) => s + e.km, 0) / d.data.efficiency.reduce((s: number, e: any) => s + e.liters, 0)).toFixed(2), d.data.efficiency.length)} />
                  )}
                  <Table rowKey="id" size="small" dataSource={d.data.fuel} pagination={{ pageSize: 10 }}
                    columns={[
                      { title: tr("วันที่"), dataIndex: "at", render: fmtDateTime },
                      { title: tr("ลิตร"), dataIndex: "liters", align: "right", render: (x, r: any) => (x === null ? (can("fuel.record") ? <FuelLiters row={r} onSaved={() => d.reload()} /> : "-") : fmtNum(x, 2)) },
                      { title: tr("ยอดเงิน"), dataIndex: "amount", align: "right", render: (x) => fmtNum(x, 2) },
                      { title: tr("ไมล์"), dataIndex: "mileage", align: "right", render: (x) => fmtNum(x) },
                      { title: tr("เต็มถัง"), dataIndex: "fullTank", render: (x) => (x ? tr("ใช่") : "-") },
                      { title: tr("คนขับ/ปั๊ม"), render: (_, r: any) => [r.driverName, r.station].filter(Boolean).join(" · ") || "-" },
                      { title: tr("ที่มา"), dataIndex: "source", render: (x) => (x === "core" ? <Tag>{tr("หน้าคนขับ")}</Tag> : <Tag color="blue">{tr("บันทึกเอง")}</Tag>) },
                      { title: tr("สลิป"), dataIndex: "slipFileIds", render: (ids) => <FleetFiles ids={ids} size={36} /> },
                    ]} />
                </>
              ),
            },
            {
              key: "mileage",
              label: tr("เลขไมล์"),
              children: (
                <>
                  {can("mileage.record") && <Button icon={<PlusOutlined />} style={{ marginBottom: 8 }} onClick={() => setModal("mileage")}>{tr("บันทึกเลขไมล์")}</Button>}
                  <Table rowKey="id" size="small" dataSource={d.data.mileage} pagination={{ pageSize: 15 }}
                    columns={[
                      { title: tr("เวลา"), dataIndex: "at", render: fmtDateTime },
                      { title: tr("เลขไมล์"), dataIndex: "mileage", align: "right", render: (x) => fmtNum(x) },
                      { title: tr("ที่มา"), dataIndex: "source", render: (x) => ({ core: tr("ขึ้นรถ/คนขับ"), manual: tr("กรอกเอง"), fuel: tr("เติมน้ำมัน"), repair: tr("ซ่อม"), maintenance: tr("บำรุง") } as any)[x] || x },
                      { title: tr("ผิดปกติ"), dataIndex: "anomaly", render: (x) => (x ? <Tag color="orange">{x}</Tag> : null) },
                      { title: tr("โดย"), dataIndex: "by" },
                    ]} />
                </>
              ),
            },
            {
              key: "inspect",
              label: tr("ตรวจก่อนออก"),
              children: (
                <>
                  {can("inspection.record") && <Button icon={<PlusOutlined />} style={{ marginBottom: 8 }} onClick={() => setModal("inspect")}>{tr("ตรวจรถก่อนออก")}</Button>}
                  <Table rowKey="id" size="small" dataSource={d.data.inspections} pagination={{ pageSize: 10 }}
                    columns={[
                      { title: tr("เวลา"), dataIndex: "at", render: fmtDateTime },
                      { title: tr("ผล"), dataIndex: "passed", render: (x) => (x ? <Tag color="green">{tr("ผ่าน")}</Tag> : <Tag color="red">{tr("ไม่ผ่าน")}</Tag>) },
                      { title: tr("ข้อที่ไม่ผ่าน"), dataIndex: "results", render: (rs: any[]) => rs.filter((x) => !x.ok).map((x) => x.name + (x.note ? ` (${x.note})` : "")).join(", ") || "-" },
                      { title: tr("ไมล์"), dataIndex: "mileage", align: "right", render: (x) => fmtNum(x) },
                      { title: tr("โดย"), dataIndex: "by" },
                    ]} />
                </>
              ),
            },
            {
              key: "incident",
              label: tr("อุบัติเหตุ/ใบสั่ง ({0})", d.data.incidents.length),
              children: (
                <>
                  {can("incident.manage") && <Button icon={<PlusOutlined />} style={{ marginBottom: 8 }} onClick={() => setModal("incident")}>{tr("บันทึกอุบัติเหตุ / ใบสั่ง")}</Button>}
                  <Table rowKey="id" size="small" dataSource={d.data.incidents} pagination={{ pageSize: 10 }}
                    columns={[
                      { title: tr("วันที่"), dataIndex: "at", render: fmtDateTime },
                      { title: tr("ชนิด"), dataIndex: "kind", render: (k) => <Tag color={k === "accident" ? "red" : k === "ticket" ? "orange" : "default"}>{INCIDENT_KIND[k]}</Tag> },
                      { title: tr("คนขับ"), dataIndex: "driverName" },
                      { title: tr("รายละเอียด"), dataIndex: "description", ellipsis: true },
                      { title: tr("ค่าปรับ/เสียหาย"), render: (_, r: any) => [r.fine ? tr("ปรับ {0}", fmtNum(r.fine, 2)) : null, r.damageCost ? tr("เสียหาย {0}", fmtNum(r.damageCost, 2)) : null, r.deductible ? tr("ส่วนแรก {0}", fmtNum(r.deductible, 2)) : null].filter(Boolean).join(" · ") || "-" },
                      { title: tr("เคลม"), dataIndex: "claimNo" },
                      { title: tr("ไฟล์"), dataIndex: "fileIds", render: (ids) => <FleetFiles ids={ids} size={36} /> },
                      { title: tr("สถานะ"), dataIndex: "status", render: (s, r: any) => (s === "open" && can("incident.manage") ? <Button size="small" onClick={async () => { if (await run(api.fleet.patch(`/incidents/${r.id}`, { status: "closed" }), tr("ปิดเรื่องแล้ว"))) d.reload(); }}>{tr("ปิดเรื่อง")}</Button> : <Tag>{s === "open" ? tr("เปิด") : tr("ปิดแล้ว")}</Tag>) },
                    ]} />
                </>
              ),
            },
          ]}
        />
      </PageCard>

      <VehicleForm open={modal === "edit"} vehicle={v} onClose={() => close()} onSaved={() => close(true)} />
      <DocModal open={modal === "doc"} vehicleId={id} docTypes={docTypes} onClose={close} />
      <MaintModal open={modal === "maint"} vehicleId={id} items={settings?.items || []} due={d.data.maintenance.due} mileage={v.mileage} onClose={close} />
      <FuelModal open={modal === "fuel"} vehicleId={id} onClose={close} />
      <MileageModal open={modal === "mileage"} vehicleId={id} current={v.mileage} onClose={close} />
      <InspectModal open={modal === "inspect"} vehicleId={id} checklist={(settings?.checklist || []).filter((c: any) => c.active)} onClose={close} />
      <IncidentModal open={modal === "incident"} vehicleId={id} onClose={close} />
      <RepairRequestModal open={modal === "repair"} vehicleId={id} mileage={v.mileage} onClose={close} />
      <RepairDrawer id={repairId} onClose={(changed) => { setRepairId(undefined); if (changed) d.reload(); }} />
    </div>
  );
}

function FuelLiters({ row, onSaved }: { row: any; onSaved: () => void }) {
  const api = usePif();
  const [v, setV] = useState<number | null>(null);
  return (
    <Space.Compact size="small">
      <InputNumber size="small" min={0} placeholder={tr("ลิตร")} value={v} onChange={setV} style={{ width: 80 }} />
      <Button size="small" disabled={!v} onClick={async () => { if (await run(api.fleet.patch(`/fuel/${row.id}`, { liters: v, fullTank: true }), tr("บันทึกลิตรแล้ว"))) onSaved(); }}>{tr("บันทึก")}</Button>
    </Space.Compact>
  );
}

function FormModal({ open, title, onClose, onSubmit, children, width = 620, initial }: { open: boolean; title: string; onClose: (changed?: any) => void; onSubmit: (v: any) => Promise<any>; children: React.ReactNode; width?: number; initial?: any }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} title={title} width={width} destroyOnClose okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} confirmLoading={busy} onCancel={() => onClose()}
      afterOpenChange={(o) => { if (o) { form.resetFields(); if (initial) form.setFieldsValue(initial); } }}
      onOk={async () => { const v = await form.validateFields(); setBusy(true); const r = await onSubmit(v); setBusy(false); if (r) onClose(r); }}>
      <Form form={form} layout="vertical" preserve={false}>{children}</Form>
    </Modal>
  );
}

function DocModal({ open, vehicleId, docTypes, onClose }: { open: boolean; vehicleId: string; docTypes: any[]; onClose: (c?: any) => void }) {
  const api = usePif();
  const [code, setCode] = useState<string>();
  const t = docTypes.find((x) => x.code === code);
  return (
    <FormModal open={open} title={tr("บันทึกเอกสาร / ต่ออายุ")} onClose={onClose}
      onSubmit={(v) => run(api.fleet.post(`/vehicles/${vehicleId}/documents`, { ...v, startDate: v.startDate?.format("YYYY-MM-DD"), expiryDate: v.expiryDate?.format("YYYY-MM-DD") }), tr("บันทึกเอกสารแล้ว"))}>
      <Row gutter={12}>
        <Col span={12}><Form.Item name="typeCode" label={tr("เอกสาร")} rules={[{ required: true, message: tr("เลือกเอกสาร") }]}><Select onChange={setCode} options={docTypes.filter((x) => x.active).map((x) => ({ value: x.code, label: x.name }))} /></Form.Item></Col>
        <Col span={12}><Form.Item name="docNo" label={tr("เลขที่ (กรมธรรม์/ใบเสร็จ)")}><Input maxLength={80} /></Form.Item></Col>
        {(code === "insurance" || code === "compulsory") && <>
          <Col span={12}><Form.Item name="provider" label={tr("บริษัทประกัน")}><Input maxLength={120} /></Form.Item></Col>
          {code === "insurance" && <Col span={12}><Form.Item name="coverClass" label={tr("ชั้นประกัน")}><Select allowClear options={["ชั้น 1", "ชั้น 2+", "ชั้น 2", "ชั้น 3+", "ชั้น 3"].map((x) => ({ value: x, label: x }))} /></Form.Item></Col>}
        </>}
        <Col span={8}><Form.Item name="startDate" label={tr("วันเริ่ม")}><DatePicker style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="expiryDate" label={tr("วันหมดอายุ")} rules={[{ required: !!t?.hasExpiry, message: tr("กรอกวันหมดอายุ") }]}><DatePicker style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="premium" label={tr("เบี้ย/ค่าธรรมเนียม")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={24}><Form.Item name="fileIds" label={tr("แนบรูป/PDF")}><FleetUpload /></Form.Item></Col>
        <Col span={24}><Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={1000} /></Form.Item></Col>
      </Row>
      {t?.hasExpiry && <Alert type="info" showIcon message={tr("ฉบับเดิมของ {0} จะถูกเก็บเป็นประวัติ และเตือนตามวันหมดอายุใหม่", t.name)} />}
    </FormModal>
  );
}

function MaintModal({ open, vehicleId, items, due, mileage, onClose }: { open: boolean; vehicleId: string; items: any[]; due: any[]; mileage: number; onClose: (c?: any) => void }) {
  const api = usePif();
  const pre = due.filter((x) => x.level !== "ok").map((x) => x.itemId);
  return (
    <FormModal open={open} title={tr("บันทึกบำรุงตามรอบ")} onClose={onClose} initial={{ itemIds: pre, doneAt: dayjs(), mileage }}
      onSubmit={(v) => sendWithConfirm((confirm) => api.fleet.post(`/vehicles/${vehicleId}/maintenance`, { ...v, doneAt: v.doneAt.format("YYYY-MM-DD"), confirm })).then((r) => { if (r) run(Promise.resolve({ data: r }), tr("บันทึกบำรุงแล้ว")); return r; })}>
      <Form.Item name="itemIds" label={tr("รายการที่ทำ")} rules={[{ required: true, message: tr("เลือกรายการ") }]}>
        <Checkbox.Group options={items.filter((i) => i.active).map((i) => ({ value: i.id, label: i.name }))} />
      </Form.Item>
      <Row gutter={12}>
        <Col span={8}><Form.Item name="doneAt" label={tr("วันที่ทำ")} rules={[{ required: true }]}><DatePicker style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="mileage" label={tr("เลขไมล์ตอนทำ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="cost" label={tr("ค่าใช้จ่ายรวม")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={12}><Form.Item name="shop" label={tr("อู่/ร้าน")}><Input maxLength={120} /></Form.Item></Col>
        <Col span={12}><Form.Item name="fileIds" label={tr("ใบเสร็จ/รูป")}><FleetUpload /></Form.Item></Col>
        <Col span={24}><Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={1000} /></Form.Item></Col>
      </Row>
    </FormModal>
  );
}

function FuelModal({ open, vehicleId, onClose }: { open: boolean; vehicleId: string; onClose: (c?: any) => void }) {
  const api = usePif();
  return (
    <FormModal open={open} title={tr("บันทึกเติมน้ำมัน")} onClose={onClose} initial={{ at: dayjs(), fullTank: true }}
      onSubmit={(v) => sendWithConfirm((confirm) => api.fleet.post(`/vehicles/${vehicleId}/fuel`, { ...v, at: v.at.toISOString(), confirm }))}>
      <Row gutter={12}>
        <Col span={12}><Form.Item name="at" label={tr("วันเวลา")} rules={[{ required: true }]}><DatePicker showTime style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={12}><Form.Item name="mileage" label={tr("เลขไมล์ตอนเติม")} rules={[{ required: true, message: tr("กรอกเลขไมล์ (ใช้คิด กม./ลิตร)") }]}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="liters" label={tr("ลิตร")} rules={[{ required: true, message: tr("กรอกลิตร") }]}><InputNumber min={0} step={0.01} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="amount" label={tr("ยอดเงิน")} rules={[{ required: true, message: tr("กรอกยอดเงิน") }]}><InputNumber min={0} step={0.01} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="fullTank" label={tr("เติมเต็มถัง")} valuePropName="checked"><Switch /></Form.Item></Col>
        <Col span={12}><Form.Item name="station" label={tr("ปั๊ม")}><Input maxLength={120} /></Form.Item></Col>
        <Col span={12}><Form.Item name="driverName" label={tr("คนขับ")}><Input maxLength={100} /></Form.Item></Col>
        <Col span={24}><Form.Item name="slipFileIds" label={tr("รูปสลิป")}><FleetUpload label={tr("แนบสลิป")} /></Form.Item></Col>
      </Row>
    </FormModal>
  );
}

function MileageModal({ open, vehicleId, current, onClose }: { open: boolean; vehicleId: string; current: number; onClose: (c?: any) => void }) {
  const api = usePif();
  return (
    <FormModal open={open} title={tr("บันทึกเลขไมล์")} onClose={onClose} width={420} initial={{ at: dayjs() }}
      onSubmit={(v) => sendWithConfirm((confirm) => api.fleet.post(`/vehicles/${vehicleId}/mileage`, { ...v, at: v.at.toISOString(), confirm }))}>
      <Form.Item name="mileage" label={tr("เลขไมล์ (ล่าสุด {0})", fmtNum(current))} rules={[{ required: true, message: tr("กรอกเลขไมล์") }]}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
      <Form.Item name="at" label={tr("วันเวลา")} rules={[{ required: true }]}><DatePicker showTime style={{ width: "100%" }} /></Form.Item>
      <Form.Item name="note" label={tr("หมายเหตุ")}><Input maxLength={500} /></Form.Item>
    </FormModal>
  );
}

function InspectModal({ open, vehicleId, checklist, onClose }: { open: boolean; vehicleId: string; checklist: any[]; onClose: (c?: any) => void }) {
  const api = usePif();
  return (
    <FormModal open={open} title={tr("ตรวจรถก่อนออก")} onClose={onClose} initial={{ createRepair: true, ...Object.fromEntries(checklist.map((c) => [`ok_${c.id}`, true])) }}
      onSubmit={(v) => sendWithConfirm((confirm) => api.fleet.post(`/vehicles/${vehicleId}/inspections`, {
        mileage: v.mileage, photoIds: v.photoIds, createRepair: v.createRepair, confirm,
        results: checklist.map((c) => ({ itemId: c.id, ok: v[`ok_${c.id}`] !== false, note: v[`note_${c.id}`] })),
      })).then((r) => { if (r) run(Promise.resolve({ data: r }), r.passed ? tr("ตรวจผ่าน") : tr("บันทึกแล้ว — สร้างใบแจ้งซ่อมให้แล้ว")); return r; })}>
      {checklist.map((c) => (
        <Row key={c.id} gutter={8} align="middle">
          <Col span={10}><Form.Item name={`ok_${c.id}`} valuePropName="checked" style={{ marginBottom: 6 }}><Checkbox>{c.name}</Checkbox></Form.Item></Col>
          <Col span={14}><Form.Item name={`note_${c.id}`} style={{ marginBottom: 6 }}><Input size="small" placeholder={tr("หมายเหตุ (ถ้าไม่ผ่าน)")} maxLength={300} /></Form.Item></Col>
        </Row>
      ))}
      <Row gutter={12} style={{ marginTop: 8 }}>
        <Col span={12}><Form.Item name="mileage" label={tr("เลขไมล์")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={12}><Form.Item name="createRepair" label={tr("ข้อไม่ผ่าน → แจ้งซ่อม")} valuePropName="checked"><Switch /></Form.Item></Col>
        <Col span={24}><Form.Item name="photoIds" label={tr("รูป (หน้าปัด/จุดที่มีปัญหา)")}><FleetUpload /></Form.Item></Col>
      </Row>
      <Alert type="info" showIcon message={tr("ติ๊กออก = ไม่ผ่าน · ไม่บังคับทำก่อนออกรถ")} />
    </FormModal>
  );
}

function IncidentModal({ open, vehicleId, onClose }: { open: boolean; vehicleId: string; onClose: (c?: any) => void }) {
  const api = usePif();
  const drivers = useLoad<any[]>(() => (api.ready && open ? api.fleet.get("/drivers") : null), [api, open]);
  return (
    <FormModal open={open} title={tr("บันทึกอุบัติเหตุ / ใบสั่ง / ความเสียหาย")} onClose={onClose} width={700} initial={{ kind: "accident", at: dayjs() }}
      onSubmit={(v) => {
        const drv = (drivers.data || []).find((x) => x.userId === v.driverUserId);
        return run(api.fleet.post(`/vehicles/${vehicleId}/incidents`, { ...v, at: v.at.toISOString(), driverName: drv ? drv.name : v.driverName }), tr("บันทึกแล้ว"));
      }}>
      <Row gutter={12}>
        <Col span={8}><Form.Item name="kind" label={tr("ชนิด")}><Select options={Object.entries(INCIDENT_KIND).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
        <Col span={8}><Form.Item name="at" label={tr("วันเวลา")} rules={[{ required: true }]}><DatePicker showTime style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="driverUserId" label={tr("คนขับ")}><Select allowClear showSearch optionFilterProp="label" options={(drivers.data || []).map((x) => ({ value: x.userId, label: x.nickname ? `${x.name} (${x.nickname})` : x.name }))} /></Form.Item></Col>
        <Col span={24}><Form.Item name="place" label={tr("สถานที่")}><Input maxLength={200} /></Form.Item></Col>
        <Col span={24}><Form.Item name="description" label={tr("รายละเอียด / ข้อหา")} rules={[{ required: true, message: tr("กรอกรายละเอียด") }]}><Input.TextArea rows={3} maxLength={2000} /></Form.Item></Col>
        <Col span={6}><Form.Item name="fine" label={tr("ค่าปรับ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={6}><Form.Item name="damageCost" label={tr("ค่าเสียหาย")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={6}><Form.Item name="deductible" label={tr("ค่าเสียหายส่วนแรก")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
        <Col span={6}><Form.Item name="paidBy" label={tr("ใครจ่าย")}><Select allowClear options={[{ value: "company", label: tr("บริษัท") }, { value: "driver", label: tr("คนขับ") }, { value: "insurance", label: tr("ประกัน") }, { value: "other", label: tr("อื่น ๆ") }]} /></Form.Item></Col>
        <Col span={12}><Form.Item name="claimNo" label={tr("เลขเคลมประกัน")}><Input maxLength={60} /></Form.Item></Col>
        <Col span={12}><Form.Item name="fileIds" label={tr("รูป/เอกสาร")}><FleetUpload /></Form.Item></Col>
      </Row>
    </FormModal>
  );
}

function RepairRequestModal({ open, vehicleId, mileage, onClose }: { open: boolean; vehicleId: string; mileage: number; onClose: (c?: any) => void }) {
  const api = usePif();
  return (
    <FormModal open={open} title={tr("แจ้งซ่อม")} onClose={onClose} initial={{ mileage }}
      onSubmit={(v) => run(api.fleet.post(`/vehicles/${vehicleId}/repairs`, v), tr("แจ้งซ่อมแล้ว — รออนุมัติ"))}>
      <Form.Item name="symptom" label={tr("อาการ / สิ่งที่ต้องซ่อม")} rules={[{ required: true, message: tr("กรอกอาการ") }]}><Input.TextArea rows={3} maxLength={2000} /></Form.Item>
      <Form.Item name="mileage" label={tr("เลขไมล์")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
      <Form.Item name="photoIds" label={tr("รูป")}><FleetUpload label={tr("ถ่าย/แนบรูป")} /></Form.Item>
    </FormModal>
  );
}
