"use client";
// ตั้งค่า HR (สิทธิ์ hr.admin): พนักงาน (ดึงจากผู้ใช้ระบบเดิม), แผนก/ตำแหน่ง, เวลางาน, จุดลงเวลา, ค่าทั่วไป (วันเก็บรูป ฯลฯ)
// การลา (hr.leave.manage): ประเภทการลา, สิทธิ์วันลารายคน, ขั้นอนุมัติ + ชั่วโมงต่อวัน/พักเที่ยง/เกณฑ์สาย
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Checkbox, DatePicker, Drawer, Form, Input, InputNumber, Modal, Select, Space, Switch, Table, Tabs, Tag, TimePicker, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { getPosition } from "@/app/lib/pif/hr-ui";
import { fmtDays, LeaveBalance, UNIT } from "@/app/lib/pif/leave-ui";
import { HolidaysAdmin } from "@/app/lib/pif/holiday-ui";

const DAYS = [["1", tr("จ.")], ["2", tr("อ.")], ["3", tr("พ.")], ["4", tr("พฤ.")], ["5", tr("ศ.")], ["6", tr("ส.")], ["7", tr("อา.")]];

export default function HrSettings() {
  const { can, loaded } = usePerms("hr");
  if (loaded && !can("hr.admin")) return <PageCard title={tr("ตั้งค่า HR")}><Alert type="warning" showIcon message={tr("ไม่มีสิทธิ์ตั้งค่า HR")} /></PageCard>;
  return (
    <PageCard title={tr("ตั้งค่า HR / พนักงาน")}>
      <Tabs items={[
        { key: "e", label: tr("พนักงาน"), children: <Employees /> },
        { key: "o", label: tr("แผนก / ตำแหน่ง"), children: <Org /> },
        { key: "s", label: tr("เวลางาน"), children: <Schedules /> },
        { key: "w", label: tr("จุดลงเวลา"), children: <Sites /> },
        { key: "g", label: tr("ค่าทั่วไป"), children: <General /> },
        ...(can("hr.holiday") ? [{ key: "h", label: tr("วันหยุดบริษัท"), children: <HolidaysAdmin /> }] : []),
        ...(can("hr.leave.manage") ? [
          { key: "lt", label: tr("ประเภทการลา"), children: <LeaveTypes /> },
          { key: "le", label: tr("สิทธิ์วันลารายคน"), children: <Entitlements /> },
          { key: "lf", label: tr("ขั้นอนุมัติการลา"), children: <LeaveFlow /> },
        ] : []),
      ]} />
    </PageCard>
  );
}

function useRefsHr() {
  const api = usePif();
  const depts = useLoad<any[]>(() => (api.ready ? api.hr.get("/departments") : null), [api]);
  const poss = useLoad<any[]>(() => (api.ready ? api.hr.get("/positions") : null), [api]);
  const sch = useLoad<any[]>(() => (api.ready ? api.hr.get("/schedules") : null), [api]);
  const sites = useLoad<any[]>(() => (api.ready ? api.hr.get("/sites") : null), [api]);
  return { depts, poss, sch, sites };
}
const opts = (l?: any[]) => (l || []).map((x) => ({ value: x.id, label: x.name }));

function Employees() {
  const api = usePif();
  const [status, setStatus] = useState("active");
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get(`/employees?status=${status}`) : null), [api, status]);
  const refs = useRefsHr();
  const [edit, setEdit] = useState<any>(null);
  const importCore = async () => {
    const p = await run<any>(api.hr.post("/employees/import-core", {}));
    if (!p) return;
    if (!p.newEmployees.length) return Modal.info({ title: tr("ไม่มีผู้ใช้ใหม่"), content: `${tr("ผู้ใช้ในระบบเดิม")} ${p.coreUsers} ${tr("คน มีทะเบียนครบแล้ว")}` });
    Modal.confirm({
      title: `${tr("เพิ่มพนักงานจากผู้ใช้ระบบเดิม")} ${p.newEmployees.length} ${tr("คน?")}`,
      content: <div style={{ maxHeight: 300, overflow: "auto" }}>{p.newEmployees.map((e: any) => <div key={e.username}>{e.username} — {e.displayName}</div>)}</div>,
      onOk: async () => (await run(api.hr.post("/employees/import-core", { apply: true }), tr("เพิ่มแล้ว"))) && l.reload(),
    });
  };
  return (
    <>
      <Space style={{ marginBottom: 12 }} wrap>
        <Select value={status} onChange={setStatus} options={[{ value: "active", label: tr("ทำงานอยู่") }, { value: "resigned", label: tr("ลาออกแล้ว") }]} />
        <Button onClick={importCore}>{tr("ดึงจากผู้ใช้ระบบเดิม")}</Button>
      </Space>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} pagination={{ pageSize: 50 }} onRow={(r) => ({ onClick: () => setEdit(r), style: { cursor: "pointer" } })} columns={[
        { title: "username", dataIndex: "username" },
        { title: tr("ชื่อ"), render: (_, e: any) => `${e.displayName}${e.nickname ? ` (${e.nickname})` : ""}` },
        { title: tr("แผนก"), render: (_, e: any) => e.department?.name || "" },
        { title: tr("ตำแหน่ง"), render: (_, e: any) => e.position?.name || "" },
        { title: tr("หัวหน้า"), render: (_, e: any) => e.supervisor?.displayName || "" },
        { title: tr("จ้าง"), dataIndex: "employmentType", render: (v) => tr(v === "daily" ? tr("รายวัน") : tr("รายเดือน")) },
        { title: tr("เช็กตำแหน่ง"), dataIndex: "geoCheck", render: (v) => (v ? "" : <Tag>{tr("ยกเว้น")}</Tag>) },
      ]} />
      <EmployeeDrawer emp={edit} refs={refs} all={l.data || []} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); l.reload(); }} />
    </>
  );
}

function EmployeeDrawer({ emp, refs, all, onClose, onSaved }: any) {
  const api = usePif();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const status = Form.useWatch("status", form);
  const save = async () => {
    const v = await form.validateFields();
    setBusy(true);
    const body = { ...v, version: emp.version, startDate: v.startDate ? v.startDate.format("YYYY-MM-DD") : null, resignedOn: v.resignedOn ? v.resignedOn.format("YYYY-MM-DD") : undefined, emergencyContact: v.ec?.name || v.ec?.phone ? v.ec : null };
    delete body.ec;
    if (v.status !== "resigned") { delete body.resignedOn; delete body.resignReason; }
    const r = await run(api.hr.patch(`/employees/${emp.id}`, body), tr("บันทึกแล้ว"));
    setBusy(false);
    if (r) onSaved();
  };
  return (
    <Drawer open={!!emp} width={520} title={emp ? `${emp.displayName} (${emp.username})` : ""} onClose={onClose} destroyOnClose extra={<Button type="primary" loading={busy} onClick={save}>{tr("บันทึก")}</Button>}>
      {emp && (
        <Form form={form} layout="vertical" initialValues={{ ...emp, startDate: emp.startDate ? dayjs(emp.startDate) : null, resignedOn: emp.resignedOn ? dayjs(emp.resignedOn) : null, ec: emp.emergencyContact || {} }}>
          <Form.Item name="displayName" label={tr("ชื่อ-นามสกุล")} rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="nickname" label={tr("ชื่อเล่น")}><Input /></Form.Item>
          <Space wrap>
            <Form.Item name="departmentId" label={tr("แผนก")}><Select allowClear style={{ width: 200 }} options={opts(refs.depts.data)} /></Form.Item>
            <Form.Item name="positionId" label={tr("ตำแหน่ง")}><Select allowClear style={{ width: 200 }} options={opts(refs.poss.data)} /></Form.Item>
          </Space>
          <Form.Item name="supervisorId" label={tr("หัวหน้า (ทับหัวหน้าแผนก)")}><Select allowClear showSearch optionFilterProp="label" options={all.filter((e: any) => e.id !== emp.id).map((e: any) => ({ value: e.id, label: e.displayName }))} /></Form.Item>
          <Space wrap>
            <Form.Item name="employmentType" label={tr("ประเภทการจ้าง")}><Select style={{ width: 140 }} options={[{ value: "monthly", label: tr("รายเดือน") }, { value: "daily", label: tr("รายวัน") }]} /></Form.Item>
            <Form.Item name="startDate" label={tr("วันเริ่มงาน")}><DatePicker format="DD/MM/YYYY" /></Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="scheduleId" label={tr("เวลางาน (ทับของตำแหน่ง)")}><Select allowClear style={{ width: 200 }} options={opts(refs.sch.data)} /></Form.Item>
            <Form.Item name="siteId" label={tr("จุดลงเวลา (ทับค่าเริ่ม)")}><Select allowClear style={{ width: 200 }} options={opts(refs.sites.data)} /></Form.Item>
          </Space>
          <Form.Item name="geoCheck" label={tr("เช็กตำแหน่งตอนลงเวลา")} valuePropName="checked" extra={tr("ปิด = ลงจากที่ไหนก็ได้ (ยังต้องใช้มือถือที่ผูก + รูปหน้า)")}><Switch /></Form.Item>
          <Space wrap>
            <Form.Item name="socialSecurityNo" label={tr("เลขประกันสังคม")} rules={[{ pattern: /^\d{13}$/, message: tr("13 หลัก") }]}><Input maxLength={13} /></Form.Item>
            <Form.Item name="shirtSize" label={tr("ขนาดเสื้อ")}><Input style={{ width: 100 }} maxLength={10} /></Form.Item>
          </Space>
          <Typography.Text strong>{tr("ผู้ติดต่อฉุกเฉิน")}</Typography.Text>
          <Space wrap>
            <Form.Item name={["ec", "name"]} label={tr("ชื่อ")}><Input /></Form.Item>
            <Form.Item name={["ec", "relation"]} label={tr("เกี่ยวข้องเป็น")}><Input style={{ width: 110 }} /></Form.Item>
            <Form.Item name={["ec", "phone"]} label={tr("โทร")}><Input style={{ width: 140 }} /></Form.Item>
          </Space>
          <Form.Item name="status" label={tr("สถานะ")}><Select options={[{ value: "active", label: tr("ทำงานอยู่") }, { value: "resigned", label: tr("ลาออก") }]} /></Form.Item>
          {status === "resigned" && (
            <>
              <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("บันทึกลาออก = ยกเลิกมือถือลงเวลาของคนนี้ทันที")} />
              <Form.Item name="resignedOn" label={tr("วันสุดท้ายที่ทำงาน")} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
              <Form.Item name="resignReason" label={tr("เหตุผล")}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
            </>
          )}
        </Form>
      )}
    </Drawer>
  );
}

function Org() {
  const api = usePif();
  const refs = useRefsHr();
  const emps = useLoad<any[]>(() => (api.ready ? api.hr.get("/employees?status=active") : null), [api]);
  const add = async (what: "departments" | "positions") => {
    let name = "";
    Modal.confirm({
      title: tr(what === "departments" ? tr("เพิ่มแผนก") : tr("เพิ่มตำแหน่ง")),
      content: <Input autoFocus onChange={(e) => (name = e.target.value)} />,
      onOk: async () => (await run(api.hr.post(`/${what}`, { name }), tr("เพิ่มแล้ว"))) && (what === "departments" ? refs.depts.reload() : refs.poss.reload()),
    });
  };
  const patch = async (what: string, id: string, b: any, reload: () => void) => (await run(api.hr.patch(`/${what}/${id}`, b), tr("บันทึกแล้ว"))) && reload();
  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <div>
        <Space style={{ marginBottom: 8 }}><Typography.Text strong>{tr("แผนก")}</Typography.Text><Button size="small" onClick={() => add("departments")}>{tr("เพิ่ม")}</Button></Space>
        <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={refs.depts.data || []} columns={[
          { title: tr("ชื่อ"), dataIndex: "name" },
          { title: tr("หัวหน้าแผนก (อนุมัติลา)"), render: (_, d: any) => <Select allowClear showSearch optionFilterProp="label" style={{ width: 220 }} value={d.headEmployeeId || undefined} onChange={(v) => patch("departments", d.id, { headEmployeeId: v || null }, refs.depts.reload)} options={(emps.data || []).map((e) => ({ value: e.id, label: e.displayName }))} /> },
        ]} />
      </div>
      <div>
        <Space style={{ marginBottom: 8 }}><Typography.Text strong>{tr("ตำแหน่ง")}</Typography.Text><Button size="small" onClick={() => add("positions")}>{tr("เพิ่ม")}</Button></Space>
        <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={refs.poss.data || []} columns={[
          { title: tr("ชื่อ"), dataIndex: "name" },
          { title: tr("แผนก"), render: (_, p: any) => <Select allowClear style={{ width: 180 }} value={p.departmentId || undefined} onChange={(v) => patch("positions", p.id, { departmentId: v || null }, refs.poss.reload)} options={opts(refs.depts.data)} /> },
          { title: tr("เวลางาน"), render: (_, p: any) => <Select allowClear style={{ width: 180 }} value={p.scheduleId || undefined} onChange={(v) => patch("positions", p.id, { scheduleId: v || null }, refs.poss.reload)} options={opts(refs.sch.data)} /> },
        ]} />
      </div>
    </Space>
  );
}

function Schedules() {
  const api = usePif();
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get("/schedules") : null), [api]);
  const [edit, setEdit] = useState<any>(null);
  const [form] = Form.useForm();
  const save = async () => {
    const v = await form.validateFields();
    const b = { name: v.name, startTime: v.start.format("HH:mm"), endTime: v.end.format("HH:mm"), workDays: v.workDays.map(Number), graceMinutes: v.graceMinutes ?? 0 };
    const r = await run(edit.id ? api.hr.patch(`/schedules/${edit.id}`, b) : api.hr.post("/schedules", b), tr("บันทึกแล้ว"));
    if (r) { setEdit(null); l.reload(); }
  };
  return (
    <>
      <Button style={{ marginBottom: 12 }} onClick={() => setEdit({})}>{tr("เพิ่มเวลางาน")}</Button>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={l.data || []} onRow={(r) => ({ onClick: () => setEdit(r), style: { cursor: "pointer" } })} columns={[
        { title: tr("ชื่อ"), dataIndex: "name" },
        { title: tr("เวลา"), render: (_, s: any) => `${s.startTime}–${s.endTime}` },
        { title: tr("วันทำงาน"), dataIndex: "workDays", render: (w: number[]) => DAYS.filter(([k]) => w.includes(Number(k))).map(([, l]) => tr(l)).join(" ") },
        { title: tr("ผ่อนผันสาย (นาที)"), dataIndex: "graceMinutes" },
      ]} />
      <Modal open={!!edit} title={tr(edit?.id ? tr("แก้เวลางาน") : tr("เพิ่มเวลางาน"))} onCancel={() => setEdit(null)} onOk={save} destroyOnClose>
        {edit && (
          <Form form={form} layout="vertical" preserve={false} initialValues={{ name: edit.name, start: dayjs(`2000-01-01T${edit.startTime || "07:40"}`), end: dayjs(`2000-01-01T${edit.endTime || "17:00"}`), workDays: (edit.workDays || [1, 2, 3, 4, 5, 6]).map(String), graceMinutes: edit.graceMinutes ?? 0 }}>
            <Form.Item name="name" label={tr("ชื่อ")} rules={[{ required: true }]}><Input /></Form.Item>
            <Space>
              <Form.Item name="start" label={tr("เข้า")} rules={[{ required: true }]}><TimePicker format="HH:mm" /></Form.Item>
              <Form.Item name="end" label={tr("ออก")} rules={[{ required: true }]}><TimePicker format="HH:mm" /></Form.Item>
              <Form.Item name="graceMinutes" label={tr("ผ่อนผัน (นาที)")} extra={tr("0 = เกินเวลาเข้า 1 นาทีก็สาย")}><InputNumber min={0} max={120} /></Form.Item>
            </Space>
            <Form.Item name="workDays" label={tr("วันทำงาน")} rules={[{ required: true }]}><Checkbox.Group options={DAYS.map(([value, label]) => ({ value, label: tr(label) }))} /></Form.Item>
          </Form>
        )}
      </Modal>
    </>
  );
}

function Sites() {
  const api = usePif();
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get("/sites") : null), [api]);
  const st = useLoad<any>(() => (api.ready ? api.hr.get("/settings") : null), [api]);
  const [edit, setEdit] = useState<any>(null);
  const [form] = Form.useForm();
  const here = async () => {
    try {
      const p = await getPosition();
      form.setFieldsValue({ lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) });
      Modal.info({ title: tr("ใช้ตำแหน่งปัจจุบันแล้ว"), content: `GPS ±${p.accuracy} ${tr("ม. — ควรยืนกลางร้านตอนกด")}` });
    } catch (e: any) {
      Modal.error({ title: tr("หาตำแหน่งไม่ได้"), content: e.message });
    }
  };
  const save = async () => {
    const v = await form.validateFields();
    const r = await run(edit.id ? api.hr.patch(`/sites/${edit.id}`, v) : api.hr.post("/sites", v), tr("บันทึกแล้ว"));
    if (r) { setEdit(null); l.reload(); st.reload(); }
  };
  const setDefault = async (id: string) => (await run(api.hr.put("/settings", { defaultSiteId: id }), tr("ตั้งเป็นค่าเริ่มแล้ว"))) && st.reload();
  return (
    <>
      <Button style={{ marginBottom: 12 }} onClick={() => setEdit({ radiusM: 50 })}>{tr("เพิ่มจุดลงเวลา")}</Button>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" pagination={false} dataSource={l.data || []} columns={[
        { title: tr("ชื่อ"), dataIndex: "name", render: (n, s: any) => <Space>{n}{st.data?.defaultSiteId === s.id && <Tag color="blue">{tr("ค่าเริ่มของทุกคน")}</Tag>}</Space> },
        { title: tr("พิกัด"), render: (_, s: any) => <a href={`https://maps.google.com/?q=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">{Number(s.lat).toFixed(5)}, {Number(s.lng).toFixed(5)}</a> },
        { title: tr("รัศมี (ม.)"), dataIndex: "radiusM" },
        { render: (_, s: any) => <Space><Button size="small" onClick={() => setEdit({ ...s, lat: Number(s.lat), lng: Number(s.lng) })}>{tr("แก้")}</Button>{st.data?.defaultSiteId !== s.id && <Button size="small" onClick={() => setDefault(s.id)}>{tr("ตั้งเป็นค่าเริ่ม")}</Button>}</Space> },
      ]} />
      <Modal open={!!edit} title={tr(edit?.id ? tr("แก้จุดลงเวลา") : tr("เพิ่มจุดลงเวลา"))} onCancel={() => setEdit(null)} onOk={save} destroyOnClose>
        {edit && (
          <Form form={form} layout="vertical" preserve={false} initialValues={edit}>
            <Form.Item name="name" label={tr("ชื่อ")} rules={[{ required: true }]}><Input placeholder={tr("เช่น ร้าน")} /></Form.Item>
            <Space>
              <Form.Item name="lat" label="lat" rules={[{ required: true }]}><InputNumber step={0.000001} style={{ width: 150 }} /></Form.Item>
              <Form.Item name="lng" label="lng" rules={[{ required: true }]}><InputNumber step={0.000001} style={{ width: 150 }} /></Form.Item>
            </Space>
            <Button onClick={here} style={{ marginBottom: 16 }}>{tr("ใช้ตำแหน่งที่ฉันยืนอยู่")}</Button>
            <Form.Item name="radiusM" label={tr("รัศมี (เมตร)")} rules={[{ required: true }]}><InputNumber min={10} max={5000} /></Form.Item>
          </Form>
        )}
      </Modal>
    </>
  );
}

function General() {
  const api = usePif();
  const st = useLoad<any>(() => (api.ready ? api.hr.get("/settings") : null), [api]);
  const sch = useLoad<any[]>(() => (api.ready ? api.hr.get("/schedules") : null), [api]);
  const [form] = Form.useForm();
  const save = async () => {
    const v = await form.validateFields();
    const body = { ...v, attendanceStart: v.attendanceStart ? v.attendanceStart.format("YYYY-MM-DD") : null };
    (await run(api.hr.put("/settings", body), tr("บันทึกแล้ว"))) && st.reload();
  };
  if (!st.data) return null;
  return (
    <Form form={form} layout="vertical" initialValues={{ ...st.data, attendanceStart: st.data.attendanceStart ? dayjs(st.data.attendanceStart) : null }} style={{ maxWidth: 420 }}>
      <Form.Item name="attendanceStart" label={tr("วันเริ่มใช้ลงเวลาจริง")} extra={tr("ก่อนวันนี้ไม่นับขาด/สายจากการไม่ลงเวลา (ข้อมูลก่อนเปิดใช้ให้ HR บันทึกเอง) · ว่าง = นับตั้งแต่วันเริ่มงาน")}><DatePicker format="DD/MM/YYYY" allowClear /></Form.Item>
      <Form.Item name="photoRetentionDays" label={tr("เก็บรูปหน้าตอนลงเวลา (วัน)")} extra={tr("เก่ากว่านี้ลบรูปอัตโนมัติ — รายการลงเวลายังอยู่")}><InputNumber min={1} max={3650} /></Form.Item>
      <Form.Item name="maxAccuracyM" label={tr("GPS คลาดเคลื่อนได้ไม่เกิน (เมตร)")} extra={tr("มากกว่านี้ = ไม่รับ ให้ไปที่โล่งแล้วลองใหม่")}><InputNumber min={10} max={1000} /></Form.Item>
      <Form.Item name="defaultScheduleId" label={tr("เวลางานค่าเริ่ม (คนที่ตำแหน่งไม่ได้ตั้ง)")}><Select allowClear options={opts(sch.data)} /></Form.Item>
      <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>
    </Form>
  );
}

// ประเภทการลา (H-06) — วันต่อปีว่าง = ไม่จำกัด/ยังไม่ตั้ง (รอ R15-H10) · พักร้อน 6 วันเมื่อครบ 1 ปี
function LeaveTypes() {
  const api = usePif();
  const l = useLoad<any[]>(() => (api.ready ? api.hr.get("/leave-types?all=1") : null), [api]);
  const [edit, setEdit] = useState<any>(null);
  const [form] = Form.useForm();
  const save = async () => {
    const v = await form.validateFields();
    const nul = (x: any) => (x === null || x === undefined ? null : x);
    const body = { ...v, daysPerYear: nul(v.daysPerYear), paidDaysPerYear: nul(v.paidDaysPerYear) };
    if (edit.id) delete body.code;
    if (await run(edit.id ? api.hr.patch(`/leave-types/${edit.id}`, body) : api.hr.post("/leave-types", body), tr("บันทึกแล้ว"))) { setEdit(null); l.reload(); }
  };
  return (
    <>
      <Button style={{ marginBottom: 12 }} onClick={() => setEdit({ units: ["full", "half", "hour"], paid: true, yearBasis: "calendar", requireYears: 0, advanceDays: 0, backdateDays: 30, deductBonus: true, inPool: true, active: true, sort: 10 })}>{tr("เพิ่มประเภทการลา")}</Button>
      <Table scroll={{ x: "max-content" }} size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} pagination={false} onRow={(r) => ({ onClick: () => setEdit({ ...r, daysPerYear: r.daysPerYear === null ? null : Number(r.daysPerYear), paidDaysPerYear: r.paidDaysPerYear === null ? null : Number(r.paidDaysPerYear) }), style: { cursor: "pointer" } })} columns={[
        { title: tr("ชื่อ"), dataIndex: "name", render: (v, t: any) => <Space>{v}{!t.active && <Tag>{tr("ปิดใช้")}</Tag>}</Space> },
        { title: tr("ลาแบบ"), dataIndex: "units", render: (u: string[]) => u.map((x) => tr(UNIT[x])).join(" / ") },
        { title: tr("วัน/ปี"), dataIndex: "daysPerYear", render: (v) => (v === null ? <Typography.Text type="secondary">{tr("ไม่จำกัด")}</Typography.Text> : fmtDays(Number(v))) },
        { title: tr("ได้ค่าจ้าง (วัน/ปี)"), dataIndex: "paidDaysPerYear", render: (v) => (v === null ? "" : fmtDays(Number(v))) },
        { title: tr("ปีนับ"), dataIndex: "yearBasis", render: (v) => (v === "anniversary" ? tr("รอบวันเริ่มงาน") : tr("ปีปฏิทิน")) },
        { title: tr("ต้องครบ (ปี)"), dataIndex: "requireYears", render: (v) => v || "" },
        { title: tr("ขอล่วงหน้า (วัน)"), dataIndex: "advanceDays", render: (v) => v || "" },
        { title: tr("ย้อนหลังได้ (วัน)"), dataIndex: "backdateDays" },
        { title: tr("ได้ค่าจ้าง"), dataIndex: "paid", render: (v) => (v ? "✓" : "") },
        { title: tr("สิทธิ์ลารวม 6 วัน"), dataIndex: "inPool", render: (v) => (v ? "✓" : "") },
        { title: tr("หักโบนัส (นอกสิทธิ์รวม)"), dataIndex: "deductBonus", render: (v, r: any) => (r.inPool ? <Typography.Text type="secondary">-</Typography.Text> : v ? "✓" : "") },
      ]} />
      <Modal open={!!edit} title={tr(edit?.id ? tr("แก้ประเภทการลา") : tr("เพิ่มประเภทการลา"))} onCancel={() => setEdit(null)} onOk={save} destroyOnClose>
        {edit && (
          <Form form={form} layout="vertical" preserve={false} initialValues={edit}>
            <Space wrap>
              <Form.Item name="name" label={tr("ชื่อ")} rules={[{ required: true }]}><Input style={{ width: 200 }} /></Form.Item>
              <Form.Item name="code" label={tr("รหัส (a-z)")} rules={[{ required: !edit.id, pattern: /^[a-z][a-z0-9_]{1,29}$/ }]}><Input style={{ width: 140 }} disabled={!!edit.id} /></Form.Item>
            </Space>
            <Form.Item name="units" label={tr("ลาได้แบบ")} rules={[{ required: true }]}><Checkbox.Group options={Object.entries(UNIT).map(([value, label]) => ({ value, label: tr(label) }))} /></Form.Item>
            <Space wrap>
              <Form.Item name="daysPerYear" label={tr("วันต่อปี (ว่าง = ไม่จำกัด)")}><InputNumber min={0} max={366} step={0.5} /></Form.Item>
              <Form.Item name="paidDaysPerYear" label={tr("ได้ค่าจ้างไม่เกิน (วัน/ปี — ว่าง = ตามสวิตช์ได้ค่าจ้าง)")}><InputNumber min={0} max={366} step={0.5} /></Form.Item>
              <Form.Item name="requireYears" label={tr("ต้องทำงานครบ (ปี)")}><InputNumber min={0} max={50} /></Form.Item>
              <Form.Item name="yearBasis" label={tr("ปีนับสิทธิ์")}><Select style={{ width: 180 }} options={[{ value: "calendar", label: tr("ปีปฏิทิน (ม.ค.–ธ.ค.)") }, { value: "anniversary", label: tr("รอบวันเริ่มงาน") }]} /></Form.Item>
            </Space>
            <Space wrap>
              <Form.Item name="advanceDays" label={tr("ต้องขอล่วงหน้า (วัน)")}><InputNumber min={0} max={365} /></Form.Item>
              <Form.Item name="backdateDays" label={tr("ขอย้อนหลังได้ (วัน)")}><InputNumber min={0} max={365} /></Form.Item>
              <Form.Item name="sort" label={tr("ลำดับ")}><InputNumber min={0} max={999} /></Form.Item>
            </Space>
            <Space wrap size="large">
              <Form.Item name="paid" label={tr("ได้ค่าจ้าง")} valuePropName="checked"><Switch /></Form.Item>
              <Form.Item name="inPool" label={tr("นับในสิทธิ์ลารวมต่อรอบโบนัส (เกินสิทธิ์ = หักโบนัส/เบี้ยขยัน)")} valuePropName="checked"><Switch /></Form.Item>
              <Form.Item name="deductBonus" label={tr("หักโบนัส (ใช้เมื่อไม่นับในสิทธิ์รวม)")} valuePropName="checked"><Switch /></Form.Item>
              <Form.Item name="active" label={tr("ใช้งาน")} valuePropName="checked"><Switch /></Form.Item>
            </Space>
          </Form>
        )}
      </Modal>
    </>
  );
}

// สิทธิ์วันลารายคน (ทับค่าของประเภท) — ต้องมีเหตุผล ลงประวัติ
function Entitlements() {
  const api = usePif();
  const emps = useLoad<any[]>(() => (api.ready ? api.hr.get("/employees?status=active") : null), [api]);
  const [emp, setEmp] = useState<string>();
  const [year, setYear] = useState(dayjs().year());
  const bal = useLoad<any>(() => (api.ready && emp ? api.hr.get(`/leave-balance?employeeId=${emp}&year=${year}`) : null), [api, emp, year]);
  const setOne = (row: any) => {
    let days: number | null = row.override?.days ?? row.allowance;
    let reason = "";
    Modal.confirm({
      title: `${tr("ตั้งสิทธิ์")}${row.leaveType.name} ${tr("ปี")} ${year}`,
      content: (
        <Space direction="vertical" style={{ width: "100%" }}>
          <InputNumber min={0} max={366} step={0.5} defaultValue={days ?? undefined} onChange={(v) => (days = v as number)} addonAfter={tr("วัน")} />
          <Input.TextArea rows={2} maxLength={300} placeholder={tr("เหตุผล (จำเป็น)")} onChange={(e) => (reason = e.target.value)} />
        </Space>
      ),
      onOk: async () => {
        if (!reason.trim()) return Promise.reject(Modal.error({ title: tr("ต้องใส่เหตุผล") }));
        if (await run(api.hr.put("/leave-entitlements", { employeeId: emp, leaveTypeId: row.leaveType.id, year, days, reason }), tr("บันทึกแล้ว"))) bal.reload();
      },
    });
  };
  const clear = async (row: any) => (await run(api.hr.put("/leave-entitlements", { employeeId: emp, leaveTypeId: row.leaveType.id, year, days: null, reason: "กลับไปใช้ค่าของประเภท" }), tr("ล้างแล้ว"))) && bal.reload();
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <Select showSearch optionFilterProp="label" placeholder={tr("เลือกพนักงาน")} style={{ minWidth: 260 }} value={emp} onChange={setEmp} options={(emps.data || []).map((e) => ({ value: e.id, label: `${e.displayName}${e.nickname ? ` (${e.nickname})` : ""}` }))} />
        <Select value={year} onChange={setYear} options={[-1, 0, 1].map((k) => ({ value: dayjs().year() + k, label: String(dayjs().year() + k) }))} />
      </Space>
      {emp && bal.data && (
        <>
          {!bal.data.employee.startDate && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ยังไม่ได้ตั้งวันเริ่มงาน — ประเภทที่ต้องทำงานครบปี (พักร้อน) จะใช้ไม่ได้จนกว่าจะตั้ง หรือตั้งสิทธิ์รายคนที่นี่")} />}
          <LeaveBalance data={bal.data} />
          <Space wrap style={{ marginTop: 12 }}>
            {bal.data.rows.map((r: any) => (
              <Space key={r.leaveType.id} size={4}>
                <Button size="small" onClick={() => setOne(r)}>{tr("ตั้ง")}{r.leaveType.name}</Button>
                {r.source === "override" && <Button size="small" type="link" onClick={() => clear(r)}>{tr("ล้าง")}</Button>}
              </Space>
            ))}
          </Space>
        </>
      )}
    </>
  );
}

// ขั้นอนุมัติการลา (H-07: ตั้งกี่ขั้นก็ได้ ค่าเริ่ม 1 ขั้น = หัวหน้า) + fallback (R15-H12) + ชั่วโมงต่อวัน/พักเที่ยง/เกณฑ์สาย
function LeaveFlow() {
  const api = usePif();
  const st = useLoad<any>(() => (api.ready ? api.hr.get("/settings") : null), [api]);
  const emps = useLoad<any[]>(() => (api.ready ? api.hr.get("/employees?status=active") : null), [api]);
  const [form] = Form.useForm();
  const empOpts = (emps.data || []).map((e) => ({ value: e.username, label: `${e.displayName} (${e.username})` }));
  const save = async () => {
    const v = await form.validateFields();
    const body = {
      leaveApproval: { steps: v.steps.map((x: any) => (x.who === "head" ? { kind: "head" } : { kind: "user", username: x.who })), fallback: v.fallback || null },
      hoursPerDay: v.hoursPerDay,
      lunch: { start: v.lunch[0].format("HH:mm"), end: v.lunch[1].format("HH:mm") },
      lateBucketMinutes: v.lateBucketMinutes,
    };
    (await run(api.hr.put("/settings", body), tr("บันทึกแล้ว"))) && st.reload();
  };
  if (!st.data) return null;
  const init = {
    steps: st.data.leaveApproval.steps.map((x: any) => ({ who: x.kind === "head" ? "head" : x.username })),
    fallback: st.data.leaveApproval.fallback,
    hoursPerDay: st.data.hoursPerDay,
    lunch: [dayjs(`2000-01-01T${st.data.lunch.start}`), dayjs(`2000-01-01T${st.data.lunch.end}`)],
    lateBucketMinutes: st.data.lateBucketMinutes,
  };
  return (
    <Form form={form} layout="vertical" initialValues={init} style={{ maxWidth: 520 }}>
      <Typography.Paragraph type="secondary">{tr("ใบลาผ่านทีละขั้นตามลำดับ · ใบที่ยื่นแล้วใช้ขั้นตอนตอนที่ยื่น (แก้ตรงนี้ไม่กระทบใบเดิม)")}</Typography.Paragraph>
      <Form.List name="steps">
        {(fields, { add, remove }) => (
          <>
            {fields.map((f, i) => (
              <Space key={f.key} align="baseline">
                <Typography.Text>{tr("ขั้น")} {i + 1}</Typography.Text>
                <Form.Item name={[f.name, "who"]} rules={[{ required: true }]}><Select style={{ width: 300 }} showSearch optionFilterProp="label" options={[{ value: "head", label: tr("หัวหน้า (รายคน หรือ หัวหน้าแผนก)") }, ...empOpts]} /></Form.Item>
                {fields.length > 1 && <Button size="small" onClick={() => remove(f.name)}>{tr("ลบ")}</Button>}
              </Space>
            ))}
            {fields.length < 5 && <Button size="small" style={{ marginBottom: 16 }} onClick={() => add({ who: "head" })}>{tr("เพิ่มขั้น")}</Button>}
          </>
        )}
      </Form.List>
      <Form.Item name="fallback" label={tr("ผู้อนุมัติแทน เมื่อไม่มีหัวหน้า หรือหัวหน้าลาเอง")} extra={tr("ว่าง = ผู้มีสิทธิ์จัดการการลา (HR)")}><Select allowClear showSearch optionFilterProp="label" options={empOpts} /></Form.Item>
      <Space wrap>
        <Form.Item name="hoursPerDay" label={tr("ชั่วโมงทำงานต่อวัน (ลารายชั่วโมง → วัน)")}><InputNumber min={1} max={24} step={0.5} /></Form.Item>
        <Form.Item name="lunch" label={tr("พักเที่ยง (ลาครึ่งวัน)")}><TimePicker.RangePicker format="HH:mm" minuteStep={5} /></Form.Item>
      </Space>
      <Form.Item name="lateBucketMinutes" label={tr("รายงานแยกสาย 'ไม่เกิน / เกิน' กี่นาที")} extra={tr("ใช้ดูประกอบเบี้ยขยัน (H-08) — การหักเงินจริงอยู่ช่วงเงินเดือน")}><InputNumber min={0} max={120} /></Form.Item>
      <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>
    </Form>
  );
}
