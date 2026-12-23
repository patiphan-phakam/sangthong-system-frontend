"use client";
// CN บริษัท: บันทึกรับ CN · หักจากเจ้าหนี้ · ได้น้อยกว่าที่ควรได้ → ผู้อนุมัติปิดพร้อมเหตุผล
import { tr } from "@/app/lib/pif/i18n";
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
    if (await run(api.finance.post("/supplier-credits", body), tr("บันทึก CN แล้ว"))) {
      setAddOpen(false);
      addForm.resetFields();
      list.reload();
    }
  };
  const allocate = async () => {
    const v = await allocForm.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.finance.post(`/supplier-credits/${allocFor.id}/allocate`, v), tr("หัก CN จากเจ้าหนี้แล้ว"))) {
      setAllocFor(null);
      allocForm.resetFields();
      list.reload();
    }
  };
  const closeShort = (c: any) => {
    let reason = "";
    Modal.confirm({
      title: tr("ปิด CN ที่ได้น้อยกว่าที่ควรได้"),
      content: (
        <>
          <p>{tr("ควรได้")}{" "}{money(c.expected)}{" "}{tr("· ได้จริง")}{" "}{money(c.amount)}</p>
          <Input.TextArea rows={3} placeholder={tr("เหตุผล (บังคับ)")} onChange={(e) => (reason = e.target.value)} />
        </>
      ),
      okText: tr("ปิด"),
      cancelText: tr("ยกเลิก"),
      onOk: async () => {
        if (!reason.trim()) throw new Error(tr("ใส่เหตุผล"));
        (await run(api.finance.post(`/supplier-credits/${c.id}/close-short`, { reason: reason.trim() }), tr("ปิดแล้ว"))) && list.reload();
      },
    });
  };

  return (
    <div>
      <PageCard
        title={tr("CN บริษัท")}
        extra={can("supplier_credit.create") && <Button type="primary" icon={<PlusOutlined />} onClick={() => { addForm.setFieldsValue({ cnDate: dayjs(), topic: "supplier_return" }); setAddOpen(true); }}>{tr("บันทึกรับ CN")}</Button>}
      >
        <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} style={{ width: 320 }} />
      </PageCard>
      <PageCard title={tr("CN {0} ใบ", list.data?.length ?? 0)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          loading={list.loading}
          dataSource={list.data || []}
          expandable={{
            rowExpandable: (c: any) => c.allocations?.length > 0,
            expandedRowRender: (c: any) => c.allocations.map((a: any) => <Tag key={a.payableId}>{a.payable?.invoiceNo}: {money(a.amount)} · {a.by}</Tag>),
          }}
          columns={[
            { title: tr("ผู้ขาย"), render: (_, c: any) => byId[c.supplierId]?.name || "-" },
            { title: tr("เลขที่ CN"), dataIndex: "supplierCnNo" },
            { title: tr("วันที่"), dataIndex: "cnDate", render: day },
            { title: tr("หัวข้อ"), dataIndex: "topic", render: (v) => CN_TOPIC[v] || v },
            { title: tr("อ้างอิง"), render: (_, c: any) => [c.refType, c.refNo].filter(Boolean).join(" ") || "-" },
            { title: tr("ควรได้"), dataIndex: "expected", align: "right", render: money },
            { title: tr("ได้จริง"), dataIndex: "amount", align: "right", render: (v, c: any) => <span style={{ color: c.expected !== null && Number(v) < Number(c.expected) ? "#cf1322" : undefined }}>{money(v)}</span> },
            { title: tr("เหลือใช้"), dataIndex: "left", align: "right", render: money },
            { title: tr("สถานะ"), dataIndex: "status", render: (v, c: any) => <><Tag color={CN_STATUS[v]?.color}>{CN_STATUS[v]?.label || v}</Tag>{c.shortReason && <Typography.Text type="secondary">{c.shortReason}</Typography.Text>}</> },
            {
              title: "",
              render: (_, c: any) => (
                <Space>
                  {c.left > 0 && c.status !== "closed_short" && can("supplier_credit.allocate") && <Button size="small" onClick={() => setAllocFor(c)}>{tr("หักเจ้าหนี้")}</Button>}
                  {c.expected !== null && Number(c.amount) < Number(c.expected) && c.status !== "closed_short" && can("supplier_credit.close_short") && (
                    <Button size="small" danger onClick={() => closeShort(c)}>{tr("ปิด (ได้น้อยกว่า)")}</Button>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </PageCard>

      <Modal title={tr("บันทึกรับ CN บริษัท")} open={addOpen} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={add} onCancel={() => setAddOpen(false)} destroyOnClose width={640}>
        <Form form={addForm} layout="vertical">
          <Form.Item name="supplierId" label={tr("ผู้ขาย")} rules={[{ required: true, message: tr("เลือกผู้ขาย") }]}>
            <SupplierSelect activeOnly={false} />
          </Form.Item>
          <Space wrap>
            <Form.Item name="topic" label={tr("หัวข้อ")} rules={[{ required: true }]}>
              <Select style={{ width: 200 }} options={Object.entries(CN_TOPIC).map(([k, v]) => ({ value: k, label: v }))} />
            </Form.Item>
            <Form.Item name="supplierCnNo" label={tr("เลขที่ CN ของบริษัท")}>
              <Input style={{ width: 180 }} />
            </Form.Item>
            <Form.Item name="cnDate" label={tr("วันที่ CN")} rules={[{ required: true, message: tr("ใส่วันที่") }]}>
              <DatePicker format="DD/MM/YYYY" />
            </Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="refType" label={tr("อ้างอิงประเภท")}>
              <Select allowClear style={{ width: 140 }} options={[{ value: "RT", label: tr("ใบคืน (RT)") }, { value: "PO", label: "PO" }, { value: "PROMO", label: tr("โปรโมชั่น") }]} />
            </Form.Item>
            <Form.Item name="refNo" label={tr("เลขที่อ้างอิง")}>
              <Input style={{ width: 180 }} />
            </Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="expected" label={tr("ยอดที่ควรได้ (ถ้ารู้)")}>
              <InputNumber min={0} style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="amount" label={tr("ยอด CN ที่ได้จริง")} rules={[{ required: true, message: tr("ใส่ยอด") }]}>
              <InputNumber min={0.01} style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="vat" label={tr("VAT ใน CN")}>
              <InputNumber min={0} style={{ width: 120 }} />
            </Form.Item>
          </Space>
        </Form>
      </Modal>

      <Modal title={tr("หัก CN {0} (เหลือ {1})", allocFor?.supplierCnNo || "", money(allocFor?.left))} open={!!allocFor} okText={tr("หัก")} cancelText={tr("ยกเลิก")} onOk={allocate} onCancel={() => setAllocFor(null)} destroyOnClose>
        <Form form={allocForm} layout="vertical">
          <Form.Item name="payableId" label={tr("ใบแจ้งหนี้")} rules={[{ required: true, message: tr("เลือกใบแจ้งหนี้") }]}>
            <Select
              loading={payables.loading}
              options={(payables.data || []).map((p) => ({ value: p.id, label: tr("{0} · ครบ {1} · ค้าง {2}", p.invoiceNo, day(p.dueDate), money(p.remaining)) }))}
            />
          </Form.Item>
          <Form.Item name="amount" label={tr("ยอดที่หัก")} rules={[{ required: true, message: tr("ใส่ยอด") }]}>
            <InputNumber min={0.01} max={allocFor?.left} style={{ width: 200 }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
