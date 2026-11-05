"use client";
// เจ้าหนี้ผู้ขาย + จ่ายเงิน (จ่าย 1 ครั้ง ตัดได้หลายใบของผู้ขายเดียวกัน)
import { DollarOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal, Radio, Segmented, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { run, useLoad, usePif, useRoles } from "@/app/lib/pif/api";
import { dateTime, day, money, PAY_METHOD, PAYABLE_STATUS } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";

const r2 = (v: number) => Math.round(v * 100) / 100;

export default function PayablesPage() {
  const api = usePif();
  const { has } = useRoles("finance");
  const { byId } = useSuppliers();
  const [supplierId, setSupplierId] = useState<string>();
  const [status, setStatus] = useState<string>("outstanding");
  const list = useLoad<any[]>(
    () => (api.ready ? api.finance.get("/payables", { params: { supplierId, status: status === "outstanding" ? undefined : status } }) : null),
    [api, supplierId, status]
  );
  const payments = useLoad<any[]>(() => (api.ready ? api.finance.get("/payments", { params: { supplierId } }) : null), [api, supplierId]);
  const [selected, setSelected] = useState<string[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [form] = Form.useForm();
  const alloc = Form.useWatch("alloc", form) || {};

  const rows = list.data || [];
  const chosen = useMemo(() => rows.filter((r) => selected.includes(r.id)), [rows, selected]);
  const sameSupplier = new Set(chosen.map((c) => c.supplierId)).size <= 1;
  const allocTotal = r2(chosen.reduce((s, c) => s + (Number(alloc[c.id]) || 0), 0));
  const today = dayjs().startOf("day");

  const openPay = () => {
    form.setFieldsValue({ method: "transfer", paidAt: dayjs(), alloc: Object.fromEntries(chosen.map((c) => [c.id, c.remaining])) });
    setPayOpen(true);
  };
  const pay = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = {
      method: v.method,
      amount: allocTotal,
      paidAt: v.paidAt ? dayjs(v.paidAt).toISOString() : undefined,
      note: v.note,
      supplierId: chosen[0]?.supplierId,
      allocations: chosen.map((c) => ({ payableId: c.id, amount: Number(v.alloc?.[c.id]) || 0 })).filter((a) => a.amount > 0),
    };
    if (await run(api.finance.post("/payments", body), `บันทึกจ่าย ${money(allocTotal)} แล้ว`)) {
      setPayOpen(false);
      setSelected([]);
      list.reload();
      payments.reload();
    }
  };

  const sumRemaining = r2(rows.reduce((s, r) => s + Number(r.remaining || 0), 0));
  const overdue = r2(rows.filter((r) => dayjs(r.dueDate).isBefore(today)).reduce((s, r) => s + Number(r.remaining || 0), 0));

  return (
    <div>
      <PageCard
        title="เจ้าหนี้ / จ่ายเงิน"
        extra={
          has("payer", "approver") && (
            <Button type="primary" icon={<DollarOutlined />} disabled={!chosen.length || !sameSupplier} onClick={openPay}>
              จ่ายเงิน {chosen.length ? `(${chosen.length} ใบ)` : ""}
            </Button>
          )
        }
      >
        <Space wrap>
          <SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={(v) => { setSupplierId(v); setSelected([]); }} style={{ width: 320 }} />
          <Segmented
            value={status}
            onChange={(v) => { setStatus(String(v)); setSelected([]); }}
            options={[
              { value: "outstanding", label: "ค้างจ่าย" },
              { value: "paid", label: "จ่ายแล้ว" },
            ]}
          />
          {status === "outstanding" && (
            <Typography.Text>
              ค้างรวม <b>{money(sumRemaining)}</b> · เกินกำหนด <b style={{ color: overdue ? "#cf1322" : undefined }}>{money(overdue)}</b>
            </Typography.Text>
          )}
        </Space>
        {!sameSupplier && <Alert style={{ marginTop: 8 }} type="warning" showIcon message="เลือกได้เฉพาะใบของผู้ขายเดียวกันต่อการจ่าย 1 ครั้ง" />}
      </PageCard>

      <PageCard title=" ">
        <Tabs
          items={[
            {
              key: "payables",
              label: `ใบแจ้งหนี้ (${rows.length})`,
              children: (
                <Table
                  rowKey="id"
                  loading={list.loading}
                  dataSource={rows}
                  pagination={{ pageSize: 30 }}
                  rowSelection={status === "outstanding" && has("payer", "approver") ? { selectedRowKeys: selected, onChange: (k) => setSelected(k as string[]) } : undefined}
                  columns={[
                    { title: "ผู้ขาย", render: (_, r: any) => byId[r.supplierId] ? `${byId[r.supplierId].code} · ${byId[r.supplierId].name}` : "-" },
                    { title: "Invoice", dataIndex: "invoiceNo" },
                    { title: "PO / ใบรับ", render: (_, r: any) => <Typography.Text type="secondary">{r.poNo} · {(r.grnNos || []).join(", ")}</Typography.Text> },
                    { title: "วันที่", dataIndex: "invoiceDate", render: day },
                    {
                      title: "ครบกำหนด",
                      dataIndex: "dueDate",
                      render: (v, r: any) => <span style={{ color: r.status !== "paid" && dayjs(v).isBefore(today) ? "#cf1322" : undefined }}>{day(v)}</span>,
                      sorter: (a: any, b: any) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf(),
                    },
                    { title: "ก่อน VAT", dataIndex: "subtotal", align: "right", render: money },
                    { title: "ส่วนลดเงินสด", dataIndex: "cashDisc", align: "right", render: money },
                    { title: "VAT", dataIndex: "vat", align: "right", render: money },
                    { title: "รวม", dataIndex: "total", align: "right", render: money },
                    { title: "ค้าง", dataIndex: "remaining", align: "right", render: (v) => <b>{money(v)}</b> },
                    { title: "สถานะ", dataIndex: "status", render: (v) => <Tag color={PAYABLE_STATUS[v]?.color}>{PAYABLE_STATUS[v]?.label || v}</Tag> },
                  ]}
                />
              ),
            },
            {
              key: "payments",
              label: `ประวัติการจ่าย (${payments.data?.length ?? 0})`,
              children: (
                <Table
                  rowKey="id"
                  loading={payments.loading}
                  dataSource={payments.data || []}
                  columns={[
                    { title: "เลขที่", dataIndex: "no" },
                    { title: "ผู้ขาย", render: (_, p: any) => byId[p.supplierId]?.name || "-" },
                    { title: "วิธี", dataIndex: "method", render: (v) => PAY_METHOD[v] || v },
                    { title: "ยอด", dataIndex: "amount", align: "right", render: money },
                    { title: "ตัดใบ", render: (_, p: any) => p.allocations.map((a: any) => `${a.payable?.invoiceNo} (${money(a.amount)})`).join(", ") },
                    { title: "หมายเหตุ", dataIndex: "note" },
                    { title: "จ่ายโดย", dataIndex: "paidBy" },
                    { title: "เมื่อ", dataIndex: "paidAt", render: dateTime },
                  ]}
                />
              ),
            },
          ]}
        />
      </PageCard>

      <Modal title={`จ่ายเงิน · ${byId[chosen[0]?.supplierId]?.name || ""}`} open={payOpen} width={760} okText={`ยืนยันจ่าย ${money(allocTotal)}`} cancelText="ยกเลิก" onOk={pay} onCancel={() => setPayOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Space wrap>
            <Form.Item name="method" label="วิธีจ่าย">
              <Radio.Group optionType="button" options={Object.entries(PAY_METHOD).map(([k, v]) => ({ value: k, label: v }))} />
            </Form.Item>
            <Form.Item name="paidAt" label="วันที่จ่าย">
              <DatePicker format="DD/MM/YYYY" />
            </Form.Item>
          </Space>
          <Table
            rowKey="id"
            size="small"
            pagination={false}
            dataSource={chosen}
            columns={[
              { title: "Invoice", dataIndex: "invoiceNo" },
              { title: "ครบกำหนด", dataIndex: "dueDate", render: day },
              { title: "ค้าง", dataIndex: "remaining", align: "right", render: money },
              {
                title: "จ่ายครั้งนี้",
                render: (_, c: any) => (
                  <Form.Item name={["alloc", c.id]} style={{ margin: 0 }} rules={[{ validator: (_, v) => (Number(v) > Number(c.remaining) + 0.005 ? Promise.reject("เกินยอดค้าง") : Promise.resolve()) }]}>
                    <InputNumber min={0} max={Number(c.remaining)} style={{ width: 140 }} />
                  </Form.Item>
                ),
              },
            ]}
            summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={3} align="right"><b>รวมจ่าย</b></Table.Summary.Cell>
                <Table.Summary.Cell index={1}><b>{money(allocTotal)}</b></Table.Summary.Cell>
              </Table.Summary.Row>
            )}
          />
          <Form.Item name="note" label="หมายเหตุ (เลขที่โอน / เลขเช็ค)" style={{ marginTop: 12 }}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
