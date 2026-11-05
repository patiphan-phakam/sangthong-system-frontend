"use client";
// จุดวางในคลังหลัก — จุดที่ผู้รับพิมพ์ใหม่ตอนรับของ ระบบสร้างให้เอง
import { PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, Modal, Space, Table } from "antd";
import { useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";

export default function LocationsPage() {
  const api = usePif();
  const { has } = useRoles("inventory");
  const list = useLoad<any[]>(() => (api.ready ? api.inventory.get("/locations") : null), [api]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.inventory.post("/locations", v), "เพิ่มจุดวางแล้ว")) {
      setOpen(false);
      form.resetFields();
      list.reload();
    }
  };

  return (
    <div>
      <PageCard
        title="จุดวาง (คลังหลัก)"
        extra={has("receiver", "approver") && <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>เพิ่มจุดวาง</Button>}
      >
        <Table
          rowKey="id"
          loading={list.loading}
          dataSource={(list.data || []).filter((l) => l.code !== "UNASSIGNED")}
          pagination={{ pageSize: 30 }}
          columns={[
            { title: "รหัส", dataIndex: "code" },
            { title: "โซน", dataIndex: "zone" },
            { title: "ชั้น", dataIndex: "shelf" },
            { title: "ช่อง", dataIndex: "slot" },
          ]}
        />
      </PageCard>
      <Modal title="เพิ่มจุดวาง" open={open} okText="บันทึก" cancelText="ยกเลิก" onOk={save} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="รหัสจุดวาง" rules={[{ required: true, message: "ใส่รหัส" }]} extra="เช่น A-01-03 (ตัวพิมพ์เล็กแปลงเป็นพิมพ์ใหญ่ให้)">
            <Input />
          </Form.Item>
          <Space>
            <Form.Item name="zone" label="โซน"><Input style={{ width: 120 }} /></Form.Item>
            <Form.Item name="shelf" label="ชั้น"><Input style={{ width: 120 }} /></Form.Item>
            <Form.Item name="slot" label="ช่อง"><Input style={{ width: 120 }} /></Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
