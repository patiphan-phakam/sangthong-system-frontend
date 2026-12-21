"use client";
// ประกาศ / ข้อมูลสำคัญของร้านถึงผู้แทน (หน้าแรกระบบผู้แทน) — ถึงทุกบริษัทหรือบางบริษัท, ปักหมุด, ช่วงวัน, ดูคนอ่าน
// API: service partner /announcements*
import { tr } from "@/app/lib/pif/i18n";
import { run, useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { useSuppliers } from "@/app/lib/pif/pickers";
import { PlusOutlined, PushpinFilled } from "@ant-design/icons";
import { Button, DatePicker, Form, Input, List, Modal, Select, Space, Switch, Table, Tag } from "antd";
import dayjs from "dayjs";
import { useState } from "react";

export default function PartnerAnnouncementsPage() {
  const api = usePif();
  const { can } = usePerms("partner");
  const canManage = can("partner.announcement.manage");
  const list = useLoad<any[]>(() => (api.ready ? api.partner.get("/announcements") : null), [api]);
  const { list: suppliers } = useSuppliers();
  const supName = (id: string) => suppliers.find((s) => s.id === id)?.name || id.slice(0, 8);
  const [editing, setEditing] = useState<any | "new" | null>(null);
  const [form] = Form.useForm();
  const [reads, setReads] = useState<any[] | null>(null);

  const openEdit = (a: any | "new") => {
    setEditing(a);
    form.setFieldsValue(a === "new" ? { title: "", body: "", supplierIds: [], pinned: false, range: [dayjs(), null] } : { ...a, range: [dayjs(a.startsAt), a.endsAt ? dayjs(a.endsAt) : null] });
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { title: v.title, body: v.body, supplierIds: v.supplierIds || [], pinned: !!v.pinned, startsAt: v.range?.[0]?.toISOString() || null, endsAt: v.range?.[1]?.toISOString() || null };
    const r = editing === "new" ? await run(api.partner.post("/announcements", body), tr("ประกาศแล้ว")) : await run(api.partner.patch(`/announcements/${editing.id}`, body), tr("บันทึกแล้ว"));
    if (r) {
      setEditing(null);
      list.reload();
    }
  };
  const toggle = async (a: any) => (await run(api.partner.patch(`/announcements/${a.id}`, { active: !a.active }), a.active ? tr("ปิดประกาศแล้ว") : tr("เปิดประกาศแล้ว"))) && list.reload();
  const showReads = async (a: any) => setReads((await run<any[]>(api.partner.get(`/announcements/${a.id}/reads`))) || []);
  const now = Date.now();
  const state = (a: any) => (!a.active ? <Tag>{tr("ปิด")}</Tag> : new Date(a.startsAt).getTime() > now ? <Tag color="blue">{tr("ยังไม่ถึงวัน")}</Tag> : a.endsAt && new Date(a.endsAt).getTime() <= now ? <Tag>{tr("หมดช่วงแล้ว")}</Tag> : <Tag color="green">{tr("แสดงอยู่")}</Tag>);

  return (
    <div>
      <PageCard title={tr("ประกาศถึงผู้แทน")} extra={canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit("new")}>{tr("เขียนประกาศ")}</Button>}>
        <Table
          rowKey="id"
          loading={list.loading}
          dataSource={list.data || []}
          pagination={{ pageSize: 20 }}
          scroll={{ x: true }}
          columns={[
            { title: tr("หัวข้อ"), render: (_, a: any) => <>{a.pinned && <PushpinFilled style={{ color: "#fa541c", marginRight: 4 }} />}<b>{a.title}</b><div style={{ fontSize: 12, color: "#8c8c8c", whiteSpace: "pre-wrap", maxWidth: 480 }}>{a.body.length > 140 ? a.body.slice(0, 140) + "…" : a.body}</div></> },
            { title: tr("ถึง"), render: (_, a: any) => (a.supplierIds?.length ? a.supplierIds.map((id: string) => <Tag key={id}>{supName(id)}</Tag>) : <Tag color="purple">{tr("ทุกบริษัท")}</Tag>) },
            { title: tr("ช่วงวัน"), render: (_, a: any) => <>{dateTime(a.startsAt)}<div>{a.endsAt ? `– ${dateTime(a.endsAt)}` : tr("ไม่มีวันจบ")}</div></> },
            { title: tr("สถานะ"), render: (_, a: any) => state(a) },
            { title: tr("อ่านแล้ว"), dataIndex: "readCount", align: "right", render: (v, a: any) => <a onClick={() => showReads(a)}>{tr("{0} คน", v)}</a> },
            { title: tr("โดย"), render: (_, a: any) => <>{a.updatedBy || a.createdBy}</> },
            { title: "", render: (_, a: any) => canManage && <Space><Button size="small" onClick={() => openEdit(a)}>{tr("แก้")}</Button><Button size="small" onClick={() => toggle(a)}>{a.active ? tr("ปิด") : tr("เปิด")}</Button></Space> },
          ]}
        />
      </PageCard>
      <Modal title={editing === "new" ? tr("เขียนประกาศ") : tr("แก้ประกาศ")} open={!!editing} onOk={save} onCancel={() => setEditing(null)} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} destroyOnClose width={640}>
        <Form form={form} layout="vertical">
          <Form.Item name="title" label={tr("หัวข้อ")} rules={[{ required: true, message: tr("ใส่หัวข้อ") }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="body" label={tr("ข้อความ")} rules={[{ required: true, message: tr("ใส่ข้อความ") }]}><Input.TextArea rows={6} maxLength={5000} showCount /></Form.Item>
          <Form.Item name="supplierIds" label={tr("ถึงบริษัท")} extra={tr("ไม่เลือก = ผู้แทนทุกบริษัท")}>
            <Select mode="multiple" showSearch optionFilterProp="label" options={suppliers.filter((s) => s.active).map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` }))} />
          </Form.Item>
          <Space wrap>
            <Form.Item name="range" label={tr("แสดงช่วง")}><DatePicker.RangePicker showTime format="DD/MM/YYYY HH:mm" allowEmpty={[false, true]} /></Form.Item>
            <Form.Item name="pinned" label={tr("ปักหมุด")} valuePropName="checked"><Switch /></Form.Item>
          </Space>
        </Form>
      </Modal>
      <Modal title={tr("คนที่อ่านแล้ว")} open={!!reads} onCancel={() => setReads(null)} footer={null}>
        <List size="small" dataSource={reads || []} locale={{ emptyText: tr("ยังไม่มีคนอ่าน") }} renderItem={(r: any) => <List.Item>{r.account?.displayName || "-"} <span style={{ color: "#8c8c8c" }}>({r.account?.username}) · {dateTime(r.readAt)}</span></List.Item>} />
      </Modal>
    </div>
  );
}
