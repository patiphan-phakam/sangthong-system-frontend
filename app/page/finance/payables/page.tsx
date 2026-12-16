"use client";
// เจ้าหนี้ผู้ขาย + จ่ายเงิน (จ่าย 1 ครั้ง ตัดได้หลายใบของผู้ขายเดียวกัน)
import { tr } from "@/app/lib/pif/i18n";
import { DollarOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal, Radio, Segmented, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, money, PAY_METHOD, PAYABLE_STATUS } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";

const r2 = (v: number) => Math.round(v * 100) / 100;

export default function PayablesPage() {
  const api = usePif();
  const { can } = usePerms("finance");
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
    if (await run(api.finance.post("/payments", body), tr("บันทึกจ่าย {0} แล้ว", money(allocTotal)))) {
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
        title={tr("เจ้าหนี้ / จ่ายเงิน")}
        extra={
          can("payment.create") && (
            <Button type="primary" icon={<DollarOutlined />} disabled={!chosen.length || !sameSupplier} onClick={openPay}>{tr("จ่ายเงิน")}{" "}{chosen.length ? tr("({0} ใบ)", chosen.length) : ""}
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
              { value: "outstanding", label: tr("ค้างจ่าย") },
              { value: "paid", label: tr("จ่ายแล้ว") },
            ]}
          />
          {status === "outstanding" && (
            <Typography.Text>{tr("ค้างรวม")}{" "}<b>{money(sumRemaining)}</b>{" "}{tr("· เกินกำหนด")}{" "}<b style={{ color: overdue ? "#cf1322" : undefined }}>{money(overdue)}</b>
            </Typography.Text>
          )}
        </Space>
        {!sameSupplier && <Alert style={{ marginTop: 8 }} type="warning" showIcon message={tr("เลือกได้เฉพาะใบของผู้ขายเดียวกันต่อการจ่าย 1 ครั้ง")} />}
      </PageCard>

      <PageCard title=" ">
        <Tabs
          items={[
            {
              key: "payables",
              label: tr("ใบแจ้งหนี้ ({0})", rows.length),
              children: (
                <Table
                  rowKey="id"
                  loading={list.loading}
                  dataSource={rows}
                  pagination={{ pageSize: 30 }}
                  rowSelection={status === "outstanding" && can("payment.create") ? { selectedRowKeys: selected, onChange: (k) => setSelected(k as string[]) } : undefined}
                  columns={[
                    { title: tr("ผู้ขาย"), render: (_, r: any) => byId[r.supplierId] ? `${byId[r.supplierId].code} · ${byId[r.supplierId].name}` : "-" },
                    { title: "Invoice", dataIndex: "invoiceNo" },
                    { title: tr("PO / ใบรับ"), render: (_, r: any) => <Typography.Text type="secondary">{r.poNo} · {(r.grnNos || []).join(", ")}</Typography.Text> },
                    { title: tr("วันที่"), dataIndex: "invoiceDate", render: day },
                    {
                      title: tr("ครบกำหนด"),
                      dataIndex: "dueDate",
                      render: (v, r: any) => <span style={{ color: r.status !== "paid" && dayjs(v).isBefore(today) ? "#cf1322" : undefined }}>{day(v)}</span>,
                      sorter: (a: any, b: any) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf(),
                    },
                    { title: tr("ก่อน VAT"), dataIndex: "subtotal", align: "right", render: money },
                    { title: tr("ส่วนลดเงินสด"), dataIndex: "cashDisc", align: "right", render: money },
                    { title: "VAT", dataIndex: "vat", align: "right", render: money },
                    { title: tr("รวม"), dataIndex: "total", align: "right", render: money },
                    { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: (v) => <b>{money(v)}</b> },
                    { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={PAYABLE_STATUS[v]?.color}>{PAYABLE_STATUS[v]?.label || v}</Tag> },
                  ]}
                />
              ),
            },
            {
              key: "payments",
              label: tr("ประวัติการจ่าย ({0})", payments.data?.length ?? 0),
              children: (
                <Table
                  rowKey="id"
                  loading={payments.loading}
                  dataSource={payments.data || []}
                  columns={[
                    { title: tr("เลขที่"), dataIndex: "no" },
                    { title: tr("ผู้ขาย"), render: (_, p: any) => byId[p.supplierId]?.name || "-" },
                    { title: tr("วิธี"), dataIndex: "method", render: (v) => PAY_METHOD[v] || v },
                    { title: tr("ยอด"), dataIndex: "amount", align: "right", render: money },
                    { title: tr("ตัดใบ"), render: (_, p: any) => p.allocations.map((a: any) => `${a.payable?.invoiceNo} (${money(a.amount)})`).join(", ") },
                    { title: tr("หมายเหตุ"), dataIndex: "note" },
                    { title: tr("จ่ายโดย"), dataIndex: "paidBy" },
                    { title: tr("เมื่อ"), dataIndex: "paidAt", render: dateTime },
                  ]}
                />
              ),
            },
          ]}
        />
      </PageCard>

      <Modal title={tr("จ่ายเงิน · {0}", byId[chosen[0]?.supplierId]?.name || "")} open={payOpen} width={760} okText={tr("ยืนยันจ่าย {0}", money(allocTotal))} cancelText={tr("ยกเลิก")} onOk={pay} onCancel={() => setPayOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Space wrap>
            <Form.Item name="method" label={tr("วิธีจ่าย")}>
              <Radio.Group optionType="button" options={Object.entries(PAY_METHOD).map(([k, v]) => ({ value: k, label: v }))} />
            </Form.Item>
            <Form.Item name="paidAt" label={tr("วันที่จ่าย")}>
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
              { title: tr("ครบกำหนด"), dataIndex: "dueDate", render: day },
              { title: tr("ค้าง"), dataIndex: "remaining", align: "right", render: money },
              {
                title: tr("จ่ายครั้งนี้"),
                render: (_, c: any) => (
                  <Form.Item name={["alloc", c.id]} style={{ margin: 0 }} rules={[{ validator: (_, v) => (Number(v) > Number(c.remaining) + 0.005 ? Promise.reject(tr("เกินยอดค้าง")) : Promise.resolve()) }]}>
                    <InputNumber min={0} max={Number(c.remaining)} style={{ width: 140 }} />
                  </Form.Item>
                ),
              },
            ]}
            summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={3} align="right"><b>{tr("รวมจ่าย")}</b></Table.Summary.Cell>
                <Table.Summary.Cell index={1}><b>{money(allocTotal)}</b></Table.Summary.Cell>
              </Table.Summary.Row>
            )}
          />
          <Form.Item name="note" label={tr("หมายเหตุ (เลขที่โอน / เลขเช็ค)")} style={{ marginTop: 12 }}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
