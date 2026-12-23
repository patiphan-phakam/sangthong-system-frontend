"use client";
// จุดวางในคลังหลัก — จุดที่ผู้รับพิมพ์ใหม่ตอนรับของ ระบบสร้างให้เอง
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, Modal, Space, Table } from "antd";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";

export default function LocationsPage() {
  const api = usePif();
  const { can } = usePerms("inventory");
  const list = useLoad<any[]>(() => (api.ready ? api.inventory.get("/locations") : null), [api]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.inventory.post("/locations", v), tr("เพิ่มจุดวางแล้ว"))) {
      setOpen(false);
      form.resetFields();
      list.reload();
    }
  };

  return (
    <div>
      <PageCard
        title={tr("จุดวาง (คลังหลัก)")}
        extra={can("location.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>{tr("เพิ่มจุดวาง")}</Button>}
      >
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          loading={list.loading}
          dataSource={(list.data || []).filter((l) => l.code !== "UNASSIGNED")}
          pagination={{ pageSize: 30 }}
          columns={[
            { title: tr("รหัส"), dataIndex: "code" },
            { title: tr("โซน"), dataIndex: "zone" },
            { title: tr("ชั้น"), dataIndex: "shelf" },
            { title: tr("ช่อง"), dataIndex: "slot" },
          ]}
        />
      </PageCard>
      <Modal title={tr("เพิ่มจุดวาง")} open={open} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label={tr("รหัสจุดวาง")} rules={[{ required: true, message: tr("ใส่รหัส") }]} extra={tr("เช่น A-01-03 (ตัวพิมพ์เล็กแปลงเป็นพิมพ์ใหญ่ให้)")}>
            <Input />
          </Form.Item>
          <Space>
            <Form.Item name="zone" label={tr("โซน")}><Input style={{ width: 120 }} /></Form.Item>
            <Form.Item name="shelf" label={tr("ชั้น")}><Input style={{ width: 120 }} /></Form.Item>
            <Form.Item name="slot" label={tr("ช่อง")}><Input style={{ width: 120 }} /></Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
