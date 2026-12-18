"use client";
// ตั้งค่า HR (สิทธิ์ hr.admin): พนักงาน (ดึงจากผู้ใช้ระบบเดิม), แผนก/ตำแหน่ง, เวลางาน, จุดลงเวลา, ค่าทั่วไป (วันเก็บรูป ฯลฯ)
import { tr } from "@/app/lib/pif/i18n";
import { Alert, Button, Checkbox, DatePicker, Drawer, Form, Input, InputNumber, Modal, Select, Space, Switch, Table, Tabs, Tag, TimePicker, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { getPosition } from "@/app/lib/pif/hr-ui";

const DAYS = [["1", "จ."], ["2", "อ."], ["3", "พ."], ["4", "พฤ."], ["5", "ศ."], ["6", "ส."], ["7", "อา."]];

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
      <Table size="small" rowKey="id" loading={l.loading} dataSource={l.data || []} pagination={{ pageSize: 50 }} onRow={(r) => ({ onClick: () => setEdit(r), style: { cursor: "pointer" } })} columns={[
        { title: "username", dataIndex: "username" },
        { title: tr("ชื่อ"), render: (_, e: any) => `${e.displayName}${e.nickname ? ` (${e.nickname})` : ""}` },
        { title: tr("แผนก"), render: (_, e: any) => e.department?.name || "" },
        { title: tr("ตำแหน่ง"), render: (_, e: any) => e.position?.name || "" },
        { title: tr("หัวหน้า"), render: (_, e: any) => e.supervisor?.displayName || "" },
        { title: tr("จ้าง"), dataIndex: "employmentType", render: (v) => tr(v === "daily" ? "รายวัน" : "รายเดือน") },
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
      title: tr(what === "departments" ? "เพิ่มแผนก" : "เพิ่มตำแหน่ง"),
      content: <Input autoFocus onChange={(e) => (name = e.target.value)} />,
      onOk: async () => (await run(api.hr.post(`/${what}`, { name }), tr("เพิ่มแล้ว"))) && (what === "departments" ? refs.depts.reload() : refs.poss.reload()),
    });
  };
  const patch = async (what: string, id: string, b: any, reload: () => void) => (await run(api.hr.patch(`/${what}/${id}`, b), tr("บันทึกแล้ว"))) && reload();
  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <div>
        <Space style={{ marginBottom: 8 }}><Typography.Text strong>{tr("แผนก")}</Typography.Text><Button size="small" onClick={() => add("departments")}>{tr("เพิ่ม")}</Button></Space>
        <Table size="small" rowKey="id" pagination={false} dataSource={refs.depts.data || []} columns={[
          { title: tr("ชื่อ"), dataIndex: "name" },
          { title: tr("หัวหน้าแผนก (อนุมัติลา)"), render: (_, d: any) => <Select allowClear showSearch optionFilterProp="label" style={{ width: 220 }} value={d.headEmployeeId || undefined} onChange={(v) => patch("departments", d.id, { headEmployeeId: v || null }, refs.depts.reload)} options={(emps.data || []).map((e) => ({ value: e.id, label: e.displayName }))} /> },
        ]} />
      </div>
      <div>
        <Space style={{ marginBottom: 8 }}><Typography.Text strong>{tr("ตำแหน่ง")}</Typography.Text><Button size="small" onClick={() => add("positions")}>{tr("เพิ่ม")}</Button></Space>
        <Table size="small" rowKey="id" pagination={false} dataSource={refs.poss.data || []} columns={[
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
      <Table size="small" rowKey="id" pagination={false} dataSource={l.data || []} onRow={(r) => ({ onClick: () => setEdit(r), style: { cursor: "pointer" } })} columns={[
        { title: tr("ชื่อ"), dataIndex: "name" },
        { title: tr("เวลา"), render: (_, s: any) => `${s.startTime}–${s.endTime}` },
        { title: tr("วันทำงาน"), dataIndex: "workDays", render: (w: number[]) => DAYS.filter(([k]) => w.includes(Number(k))).map(([, l]) => tr(l)).join(" ") },
        { title: tr("ผ่อนผันสาย (นาที)"), dataIndex: "graceMinutes" },
      ]} />
      <Modal open={!!edit} title={tr(edit?.id ? "แก้เวลางาน" : "เพิ่มเวลางาน")} onCancel={() => setEdit(null)} onOk={save} destroyOnClose>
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
      <Table size="small" rowKey="id" pagination={false} dataSource={l.data || []} columns={[
        { title: tr("ชื่อ"), dataIndex: "name", render: (n, s: any) => <Space>{n}{st.data?.defaultSiteId === s.id && <Tag color="blue">{tr("ค่าเริ่มของทุกคน")}</Tag>}</Space> },
        { title: tr("พิกัด"), render: (_, s: any) => <a href={`https://maps.google.com/?q=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">{Number(s.lat).toFixed(5)}, {Number(s.lng).toFixed(5)}</a> },
        { title: tr("รัศมี (ม.)"), dataIndex: "radiusM" },
        { render: (_, s: any) => <Space><Button size="small" onClick={() => setEdit({ ...s, lat: Number(s.lat), lng: Number(s.lng) })}>{tr("แก้")}</Button>{st.data?.defaultSiteId !== s.id && <Button size="small" onClick={() => setDefault(s.id)}>{tr("ตั้งเป็นค่าเริ่ม")}</Button>}</Space> },
      ]} />
      <Modal open={!!edit} title={tr(edit?.id ? "แก้จุดลงเวลา" : "เพิ่มจุดลงเวลา")} onCancel={() => setEdit(null)} onOk={save} destroyOnClose>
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
    (await run(api.hr.put("/settings", v), tr("บันทึกแล้ว"))) && st.reload();
  };
  if (!st.data) return null;
  return (
    <Form form={form} layout="vertical" initialValues={st.data} style={{ maxWidth: 420 }}>
      <Form.Item name="photoRetentionDays" label={tr("เก็บรูปหน้าตอนลงเวลา (วัน)")} extra={tr("เก่ากว่านี้ลบรูปอัตโนมัติ — รายการลงเวลายังอยู่")}><InputNumber min={1} max={3650} /></Form.Item>
      <Form.Item name="maxAccuracyM" label={tr("GPS คลาดเคลื่อนได้ไม่เกิน (เมตร)")} extra={tr("มากกว่านี้ = ไม่รับ ให้ไปที่โล่งแล้วลองใหม่")}><InputNumber min={10} max={1000} /></Form.Item>
      <Form.Item name="defaultScheduleId" label={tr("เวลางานค่าเริ่ม (คนที่ตำแหน่งไม่ได้ตั้ง)")}><Select allowClear options={opts(sch.data)} /></Form.Item>
      <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>
    </Form>
  );
}
