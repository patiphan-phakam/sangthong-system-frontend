"use client";
import { InboxOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Form, Modal, Select, Space, Table, Tabs, Tag } from "antd";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { dateTime, money, PO_STATUS } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";
import { LinesEditor, toApiLines } from "./components/lines-editor";
import { RetroModal } from "./components/retro-modal";
import ReorderPage from "../reorder/page";

// หน้าสร้าง PO: แท็บ "ใบสั่งซื้อ" + แท็บ "จุดสั่งซื้อ" (ภาพรวมสินค้าถึงจุดสั่ง สร้างร่าง PO ได้จากแท็บนี้ — พี่แจ็ค 2026-11-21)
export default function PoPage() {
  const sp = useSearchParams();
  const [tab, setTab] = useState(sp.get("tab") === "reorder" ? "reorder" : "pos");
  return (
    <Tabs
      activeKey={tab}
      onChange={setTab}
      destroyInactiveTabPane={false}
      items={[
        { key: "pos", label: "ใบสั่งซื้อ", children: <PoListPage /> },
        { key: "reorder", label: "จุดสั่งซื้อ (ภาพรวม)", children: <ReorderPage /> },
      ]}
    />
  );
}

function PoListPage() {
  const api = usePif();
  const router = useRouter();
  const { has } = useRoles("purchasing");
  const { byId } = useSuppliers();
  const sp = useSearchParams();
  const [status, setStatus] = useState<string | undefined>(sp.get("status") || undefined);
  const [supplierId, setSupplierId] = useState<string>();
  const { data, loading } = useLoad<any[]>(
    () => (api.ready ? api.purchasing.get("/pos", { params: { status, supplierId } }) : null),
    [api, status, supplierId]
  );

  const [open, setOpen] = useState(false);
  const [retroOpen, setRetroOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const formSupplier = Form.useWatch("supplierId", form);

  const create = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const lines = toApiLines(v.lines);
    if (!lines.length) return;
    setSaving(true);
    const po = await run<any>(api.purchasing.post("/pos", { supplierId: v.supplierId, departmentId: v.departmentId, lines }), "สร้าง PO แล้ว");
    setSaving(false);
    if (po) {
      setOpen(false);
      form.resetFields();
      router.push(`/page/purchasing/pos/${po.id}`);
    }
  };

  return (
    <div>
      <PageCard
        title="ใบสั่งซื้อ (PO)"
        extra={
          <Space wrap>
            {has("receiver", "buyer", "approver") && <Button icon={<InboxOutlined />} onClick={() => setRetroOpen(true)}>รับของที่ไม่มี PO</Button>}
            {has("buyer", "approver") && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
                สร้าง PO
              </Button>
            )}
          </Space>
        }
      >
        <Space wrap>
          <Select
            allowClear
            placeholder="ทุกสถานะ"
            style={{ width: 200 }}
            value={status}
            onChange={setStatus}
            options={Object.entries(PO_STATUS).map(([k, v]) => ({ value: k, label: v.label }))}
          />
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
        </Space>
      </PageCard>
      <PageCard title={`รายการ ${data?.length ?? 0} ใบ`}>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={data || []}
          pagination={{ pageSize: 20 }}
          columns={[
            { title: "เลขที่", dataIndex: "no", render: (v, r: any) => <><Link href={`/page/purchasing/pos/${r.id}`}>{v}</Link>{r.isRetro && <Tag color="volcano" style={{ marginLeft: 4 }}>ไม่มี PO</Tag>}</> },
            { title: "ผู้ขาย", render: (_, r: any) => (r.supplier ? `${r.supplier.code} · ${r.supplier.name}` : byId[r.supplierId]?.name) },
            { title: "สถานะ", dataIndex: "status", render: (v) => <Tag color={PO_STATUS[v]?.color}>{PO_STATUS[v]?.label || v}</Tag> },
            { title: "รายการ", render: (_, r: any) => r.lines?.length ?? 0, align: "right" },
            { title: "ยอดรวม", render: (_, r: any) => money(r.totals?.total), align: "right" },
            { title: "สร้างโดย", dataIndex: "createdBy" },
            { title: "สร้างเมื่อ", dataIndex: "createdAt", render: dateTime },
          ]}
        />
      </PageCard>

      <RetroModal open={retroOpen} onClose={() => setRetroOpen(false)} />
      <Modal
        title="สร้างใบสั่งซื้อ"
        open={open}
        width={1150}
        okText="บันทึกเป็นร่าง"
        cancelText="ยกเลิก"
        confirmLoading={saving}
        onOk={create}
        onCancel={() => setOpen(false)}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ lines: [{ qty: 1 }] }}
          onValuesChange={(c) => "supplierId" in c && form.setFieldValue("departmentId", undefined)}
        >
          <Space wrap>
            <Form.Item name="supplierId" label="ผู้ขาย" rules={[{ required: true, message: "เลือกผู้ขาย" }]} style={{ width: 360 }}>
              <SupplierSelect />
            </Form.Item>
            <Form.Item name="departmentId" label="แผนก (ถ้ามี)" style={{ width: 260 }}>
              <Select
                allowClear
                placeholder="เลือกแผนก"
                options={(byId[formSupplier]?.departments || []).map((d) => ({ value: d.id, label: d.name }))}
              />
            </Form.Item>
          </Space>
          <LinesEditor form={form} />
        </Form>
      </Modal>
    </div>
  );
}
