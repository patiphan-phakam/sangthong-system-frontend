"use client";
// ผู้ขาย + แผนก + เซลล์ — แก้ได้เฉพาะผู้อนุมัติ
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, InputNumber, List, Modal, Select, Space, Switch, Table, Tag, Typography } from "antd";
import { useState } from "react";
import { run, usePif, usePerms } from "@/app/lib/pif/api";
import { PAY_MODE } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { Supplier, useSuppliers } from "@/app/lib/pif/pickers";

export default function SuppliersPage() {
  const api = usePif();
  const { can } = usePerms("purchasing");
  const canEdit = can("supplier.manage");
  const canRep = can("supplier.reps");
  const { list, reload } = useSuppliers();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  const [form] = Form.useForm();

  const openEdit = (s: Supplier | "new") => {
    setEditing(s);
    form.setFieldsValue(
      s === "new"
        ? { creditDays: 30, payMode: "per_invoice", vat: true, minExpiryMonths: 12, active: true }
        : { code: s.code, name: s.name, creditDays: s.creditDays, payMode: s.payMode, vat: s.vat, minExpiryMonths: s.minExpiryMonths, active: s.active }
    );
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r =
      editing === "new"
        ? await run(api.purchasing.post("/suppliers", v), "เพิ่มผู้ขายแล้ว")
        : await run(api.purchasing.patch(`/suppliers/${(editing as Supplier).id}`, { ...v, code: undefined }), "บันทึกแล้ว");
    if (r) {
      setEditing(null);
      reload();
    }
  };
  const addDept = (s: Supplier) => {
    let name = "";
    Modal.confirm({
      title: `เพิ่มแผนกของ ${s.name}`,
      content: <Input autoFocus placeholder="ชื่อแผนก" onChange={(e) => (name = e.target.value)} />,
      okText: "เพิ่ม",
      cancelText: "ยกเลิก",
      onOk: async () => (await run(api.purchasing.post(`/suppliers/${s.id}/departments`, { name }), "เพิ่มแผนกแล้ว")) && reload(),
    });
  };
  const addRep = (deptId: string, deptName: string) => {
    const v: any = {};
    Modal.confirm({
      title: `เพิ่มเซลล์ · ${deptName}`,
      content: (
        <Space direction="vertical" style={{ width: "100%" }}>
          <Input placeholder="ชื่อ" onChange={(e) => (v.name = e.target.value)} />
          <Input placeholder="เบอร์โทร" onChange={(e) => (v.phone = e.target.value)} />
          <Input placeholder="LINE ID" onChange={(e) => (v.lineId = e.target.value)} />
        </Space>
      ),
      okText: "เพิ่ม",
      cancelText: "ยกเลิก",
      onOk: async () => (await run(api.purchasing.post(`/departments/${deptId}/reps`, v), "เพิ่มเซลล์แล้ว")) && reload(),
    });
  };

  const rows = list.filter((s) => !q || `${s.code} ${s.name}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageCard
        title="ผู้ขาย"
        extra={
          canEdit && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit("new")}>
              เพิ่มผู้ขาย
            </Button>
          )
        }
      >
        <Input.Search allowClear placeholder="ค้นรหัส / ชื่อ" style={{ width: 320 }} onChange={(e) => setQ(e.target.value)} />
      </PageCard>
      <PageCard title={`ทั้งหมด ${rows.length} ราย`}>
        <Table
          rowKey="id"
          dataSource={rows}
          pagination={{ pageSize: 20 }}
          expandable={{
            expandedRowRender: (s: Supplier) => (
              <div>
                <List
                  size="small"
                  header={
                    <Space>
                      <b>แผนก / เซลล์</b>
                      {canEdit && <Button size="small" icon={<PlusOutlined />} onClick={() => addDept(s)}>เพิ่มแผนก</Button>}
                    </Space>
                  }
                  dataSource={s.departments}
                  locale={{ emptyText: "ยังไม่มีแผนก" }}
                  renderItem={(d) => (
                    <List.Item
                      actions={canRep ? [<a key="rep" onClick={() => addRep(d.id, d.name)}>เพิ่มเซลล์</a>] : []}
                    >
                      <Space wrap>
                        <b>{d.name}</b>
                        {d.reps.map((r) => (
                          <Tag key={r.id}>
                            {r.name}
                            {r.phone ? ` · ${r.phone}` : ""}
                            {r.lineId ? ` · LINE ${r.lineId}` : ""}
                          </Tag>
                        ))}
                      </Space>
                    </List.Item>
                  )}
                />
              </div>
            ),
          }}
          columns={[
            { title: "รหัส", dataIndex: "code" },
            { title: "ชื่อ", dataIndex: "name" },
            { title: "เครดิต", dataIndex: "creditDays", align: "right", render: (v) => `${v} วัน` },
            { title: "การจ่าย", dataIndex: "payMode", render: (v) => PAY_MODE[v] || v },
            { title: "VAT", dataIndex: "vat", render: (v) => (v ? "มี" : "ไม่มี") },
            { title: "อายุขั้นต่ำ", dataIndex: "minExpiryMonths", align: "right", render: (v) => `${v} เดือน` },
            { title: "สถานะ", dataIndex: "active", render: (v) => (v ? <Tag color="green">ใช้งาน</Tag> : <Tag>ปิด</Tag>) },
            { title: "", render: (_, s: Supplier) => canEdit && <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(s)} /> },
          ]}
        />
      </PageCard>

      <Modal
        title={editing === "new" ? "เพิ่มผู้ขาย" : `แก้ผู้ขาย ${(editing as Supplier)?.code || ""}`}
        open={!!editing}
        okText="บันทึก"
        cancelText="ยกเลิก"
        onOk={save}
        onCancel={() => setEditing(null)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="รหัสผู้ขาย (ตาม MemberSoft)" rules={[{ required: true, message: "ใส่รหัส" }]}>
            <Input disabled={editing !== "new"} />
          </Form.Item>
          <Form.Item name="name" label="ชื่อ" rules={[{ required: true, message: "ใส่ชื่อ" }]}>
            <Input />
          </Form.Item>
          <Space wrap>
            <Form.Item name="creditDays" label="เครดิต (วัน)">
              <InputNumber min={0} />
            </Form.Item>
            <Form.Item name="payMode" label="การจ่าย">
              <Select style={{ width: 180 }} options={Object.entries(PAY_MODE).map(([k, v]) => ({ value: k, label: v }))} />
            </Form.Item>
            <Form.Item name="minExpiryMonths" label="อายุสินค้าขั้นต่ำ (เดือน)">
              <InputNumber min={0} />
            </Form.Item>
          </Space>
          <Space size="large">
            <Form.Item name="vat" label="มี VAT" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="active" label="ใช้งาน" valuePropName="checked">
              <Switch disabled={editing === "new"} />
            </Form.Item>
          </Space>
          <Typography.Text type="secondary">รหัสแก้ไม่ได้หลังสร้าง</Typography.Text>
        </Form>
      </Modal>
    </div>
  );
}
