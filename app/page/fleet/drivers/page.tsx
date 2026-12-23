"use client";
// คนขับและใบขับขี่ (VAL-0009 C-08): คนขับสลับคันกันได้ — ตารางเวรใช้หน้า "ปฏิทินคนขับ" เดิม; ที่นี่เก็บใบขับขี่ + เตือนก่อนหมด
import { tr } from "@/app/lib/pif/i18n";
import { Button, Col, DatePicker, Form, Input, Modal, Row, Select, Space, Table, Tag } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { FleetFiles, FleetUpload, fmtDate } from "@/app/lib/pif/fleet-ui";

export default function DriversPage() {
  const api = usePif();
  const { can } = usePerms("fleet");
  const list = useLoad<any[]>(() => (api.ready ? api.fleet.get("/drivers") : null), [api]);
  const [q, setQ] = useState("");
  const [onlyLic, setOnlyLic] = useState(false);
  const [edit, setEdit] = useState<any>();
  const [form] = Form.useForm();
  const rows = (list.data || []).filter((d) => (!q || `${d.name} ${d.nickname || ""}`.toLowerCase().includes(q.toLowerCase())) && (!onlyLic || d.license));
  const left = (s?: string) => (s ? dayjs(s).diff(dayjs().startOf("day"), "day") : null);
  const openEdit = (d: any) => {
    setEdit(d);
    form.resetFields();
    form.setFieldsValue({ ...d.license, name: d.license?.name || d.name, expiryDate: d.license?.expiryDate ? dayjs(d.license.expiryDate) : undefined });
  };
  const save = async () => {
    const v = await form.validateFields();
    if (await run(api.fleet.put(`/licenses/${edit.userId}`, { ...v, expiryDate: v.expiryDate?.format("YYYY-MM-DD") }), tr("บันทึกใบขับขี่แล้ว"))) { setEdit(undefined); list.reload(); }
  };
  return (
    <div>
      <PageCard title={tr("คนขับ / ใบขับขี่")}>
        <Space wrap>
          <Input.Search allowClear placeholder={tr("ชื่อ / ชื่อเล่น")} onSearch={setQ} style={{ width: 260 }} />
          <Select value={onlyLic ? "lic" : "all"} onChange={(v) => setOnlyLic(v === "lic")} style={{ width: 220 }} options={[{ value: "all", label: tr("ผู้ใช้ทั้งหมด") }, { value: "lic", label: tr("เฉพาะที่บันทึกใบขับขี่") }]} />
        </Space>
        <div style={{ color: "#888", marginTop: 8 }}>{tr("ตารางเวรคนขับ ↔ สายส่ง ใช้หน้าปฏิทินคนขับเดิม (เมนูคนขับ)")}</div>
      </PageCard>
      <PageCard title={tr("{0} คน", rows.length)}>
        <Table scroll={{ x: "max-content" }} rowKey="userId" size="small" loading={list.loading} dataSource={rows} pagination={{ pageSize: 50 }}
          columns={[
            { title: tr("ชื่อ"), render: (_, d: any) => <Space>{d.name}{d.nickname && <Tag>{d.nickname}</Tag>}</Space> },
            { title: tr("เลขที่ / ประเภท"), render: (_, d: any) => (d.license ? [d.license.licenseNo, d.license.licenseType].filter(Boolean).join(" · ") || "-" : "-") },
            {
              title: tr("หมดอายุ"),
              render: (_, d: any) => {
                const n = left(d.license?.expiryDate);
                if (n === null) return "-";
                return <Space>{fmtDate(d.license.expiryDate)}{n < 0 ? <Tag color="red">{tr("หมดแล้ว")}</Tag> : n <= 60 ? <Tag color="gold">{tr("อีก {0} วัน", n)}</Tag> : null}</Space>;
              },
            },
            { title: tr("ไฟล์"), render: (_, d: any) => <FleetFiles ids={d.license?.fileIds} size={36} /> },
            { title: "", render: (_, d: any) => can("license.manage") && <Button size="small" onClick={() => openEdit(d)}>{d.license ? tr("แก้") : tr("บันทึกใบขับขี่")}</Button> },
          ]} />
      </PageCard>
      <Modal open={!!edit} title={tr("ใบขับขี่ — {0}", edit?.name || "")} onCancel={() => setEdit(undefined)} onOk={save} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={24}><Form.Item name="name" label={tr("ชื่อตามใบขับขี่")} rules={[{ required: true }]}><Input maxLength={120} /></Form.Item></Col>
            <Col span={12}><Form.Item name="licenseNo" label={tr("เลขที่ใบขับขี่")}><Input maxLength={40} /></Form.Item></Col>
            <Col span={12}><Form.Item name="licenseType" label={tr("ประเภท")}><Select allowClear options={[tr("ส่วนบุคคล ชั่วคราว"), tr("ส่วนบุคคล 5 ปี"), tr("ส่วนบุคคล ตลอดชีพ"), tr("ท.1"), tr("ท.2"), tr("ท.3"), tr("ท.4"), tr("รถจักรยานยนต์")].map((x) => ({ value: x, label: tr(x) }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="expiryDate" label={tr("วันหมดอายุ")}><DatePicker style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={24}><Form.Item name="fileIds" label={tr("รูปใบขับขี่")}><FleetUpload /></Form.Item></Col>
            <Col span={24}><Form.Item name="note" label={tr("หมายเหตุ")}><Input maxLength={500} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}
