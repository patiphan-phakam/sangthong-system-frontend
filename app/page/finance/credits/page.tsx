"use client";
// CN บริษัท: บันทึกรับ CN · หักจากเจ้าหนี้ · ได้น้อยกว่าที่ควรได้ → ผู้อนุมัติปิดพร้อมเหตุผล
import { PlusOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { CN_STATUS, CN_TOPIC, day, money } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";

export default function CreditsPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const { byId } = useSuppliers();
  const [supplierId, setSupplierId] = useState<string>();
  const list = useLoad<any[]>(() => (api.ready ? api.finance.get("/supplier-credits", { params: { supplierId } }) : null), [api, supplierId]);
  const [addOpen, setAddOpen] = useState(false);
  const [addForm] = Form.useForm();
  const [allocFor, setAllocFor] = useState<any>(null);
  const [allocForm] = Form.useForm();
  const payables = useLoad<any[]>(
    () => (api.ready && allocFor ? api.finance.get("/payables", { params: { supplierId: allocFor.supplierId } }) : null),
    [api, allocFor]
  );

  const add = async () => {
    const v = await addForm.validateFields().catch(() => null);
    if (!v) return;
    const body = { ...v, cnDate: dayjs(v.cnDate).format("YYYY-MM-DD") };
    if (await run(api.finance.post("/supplier-credits", body), "บันทึก CN แล้ว")) {
      setAddOpen(false);
      addForm.resetFields();
      list.reload();
    }
  };
  const allocate = async () => {
    const v = await allocForm.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.finance.post(`/supplier-credits/${allocFor.id}/allocate`, v), "หัก CN จากเจ้าหนี้แล้ว")) {
      setAllocFor(null);
      allocForm.resetFields();
      list.reload();
    }
  };
  const closeShort = (c: any) => {
    let reason = "";
    Modal.confirm({
      title: "ปิด CN ที่ได้น้อยกว่าที่ควรได้",
      content: (
        <>
          <p>ควรได้ {money(c.expected)} · ได้จริง {money(c.amount)}</p>
          <Input.TextArea rows={3} placeholder="เหตุผล (บังคับ)" onChange={(e) => (reason = e.target.value)} />
        </>
      ),
      okText: "ปิด",
      cancelText: "ยกเลิก",
      onOk: async () => {
        if (!reason.trim()) throw new Error("ใส่เหตุผล");
        (await run(api.finance.post(`/supplier-credits/${c.id}/close-short`, { reason: reason.trim() }), "ปิดแล้ว")) && list.reload();
      },
    });
  };

  return (
    <div>
      <PageCard
        title="CN บริษัท"
        extra={can("supplier_credit.create") && <Button type="primary" icon={<PlusOutlined />} onClick={() => { addForm.setFieldsValue({ cnDate: dayjs(), topic: "supplier_return" }); setAddOpen(true); }}>บันทึกรับ CN</Button>}
      >
        <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
      </PageCard>
      <PageCard title={`CN ${list.data?.length ?? 0} ใบ`}>
        <Table
          rowKey="id"
          loading={list.loading}
          dataSource={list.data || []}
          expandable={{
            rowExpandable: (c: any) => c.allocations?.length > 0,
            expandedRowRender: (c: any) => c.allocations.map((a: any) => <Tag key={a.payableId}>{a.payable?.invoiceNo}: {money(a.amount)} · {a.by}</Tag>),
          }}
          columns={[
            { title: "ผู้ขาย", render: (_, c: any) => byId[c.supplierId]?.name || "-" },
            { title: "เลขที่ CN", dataIndex: "supplierCnNo" },
            { title: "วันที่", dataIndex: "cnDate", render: day },
            { title: "หัวข้อ", dataIndex: "topic", render: (v) => CN_TOPIC[v] || v },
            { title: "อ้างอิง", render: (_, c: any) => [c.refType, c.refNo].filter(Boolean).join(" ") || "-" },
            { title: "ควรได้", dataIndex: "expected", align: "right", render: money },
            { title: "ได้จริง", dataIndex: "amount", align: "right", render: (v, c: any) => <span style={{ color: c.expected !== null && Number(v) < Number(c.expected) ? "#cf1322" : undefined }}>{money(v)}</span> },
            { title: "เหลือใช้", dataIndex: "left", align: "right", render: money },
            { title: "สถานะ", dataIndex: "status", render: (v, c: any) => <><Tag color={CN_STATUS[v]?.color}>{CN_STATUS[v]?.label || v}</Tag>{c.shortReason && <Typography.Text type="secondary">{c.shortReason}</Typography.Text>}</> },
            {
              title: "",
              render: (_, c: any) => (
                <Space>
                  {c.left > 0 && c.status !== "closed_short" && can("supplier_credit.allocate") && <Button size="small" onClick={() => setAllocFor(c)}>หักเจ้าหนี้</Button>}
                  {c.expected !== null && Number(c.amount) < Number(c.expected) && c.status !== "closed_short" && can("supplier_credit.close_short") && (
                    <Button size="small" danger onClick={() => closeShort(c)}>ปิด (ได้น้อยกว่า)</Button>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </PageCard>

      <Modal title="บันทึกรับ CN บริษัท" open={addOpen} okText="บันทึก" cancelText="ยกเลิก" onOk={add} onCancel={() => setAddOpen(false)} destroyOnClose width={640}>
        <Form form={addForm} layout="vertical">
          <Form.Item name="supplierId" label="ผู้ขาย" rules={[{ required: true, message: "เลือกผู้ขาย" }]}>
            <SupplierSelect activeOnly={false} />
          </Form.Item>
          <Space wrap>
            <Form.Item name="topic" label="หัวข้อ" rules={[{ required: true }]}>
              <Select style={{ width: 200 }} options={Object.entries(CN_TOPIC).map(([k, v]) => ({ value: k, label: v }))} />
            </Form.Item>
            <Form.Item name="supplierCnNo" label="เลขที่ CN ของบริษัท">
              <Input style={{ width: 180 }} />
            </Form.Item>
            <Form.Item name="cnDate" label="วันที่ CN" rules={[{ required: true, message: "ใส่วันที่" }]}>
              <DatePicker format="DD/MM/YYYY" />
            </Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="refType" label="อ้างอิงประเภท">
              <Select allowClear style={{ width: 140 }} options={[{ value: "RT", label: "ใบคืน (RT)" }, { value: "PO", label: "PO" }, { value: "PROMO", label: "โปรโมชั่น" }]} />
            </Form.Item>
            <Form.Item name="refNo" label="เลขที่อ้างอิง">
              <Input style={{ width: 180 }} />
            </Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="expected" label="ยอดที่ควรได้ (ถ้ารู้)">
              <InputNumber min={0} style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="amount" label="ยอด CN ที่ได้จริง" rules={[{ required: true, message: "ใส่ยอด" }]}>
              <InputNumber min={0.01} style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="vat" label="VAT ใน CN">
              <InputNumber min={0} style={{ width: 120 }} />
            </Form.Item>
          </Space>
        </Form>
      </Modal>

      <Modal title={`หัก CN ${allocFor?.supplierCnNo || ""} (เหลือ ${money(allocFor?.left)})`} open={!!allocFor} okText="หัก" cancelText="ยกเลิก" onOk={allocate} onCancel={() => setAllocFor(null)} destroyOnClose>
        <Form form={allocForm} layout="vertical">
          <Form.Item name="payableId" label="ใบแจ้งหนี้" rules={[{ required: true, message: "เลือกใบแจ้งหนี้" }]}>
            <Select
              loading={payables.loading}
              options={(payables.data || []).map((p) => ({ value: p.id, label: `${p.invoiceNo} · ครบ ${day(p.dueDate)} · ค้าง ${money(p.remaining)}` }))}
            />
          </Form.Item>
          <Form.Item name="amount" label="ยอดที่หัก" rules={[{ required: true, message: "ใส่ยอด" }]}>
            <InputNumber min={0.01} max={allocFor?.left} style={{ width: 200 }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
