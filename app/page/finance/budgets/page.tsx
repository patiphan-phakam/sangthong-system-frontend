"use client";
// งบเงินสด: รวม / รายบริษัท · วัน / สัปดาห์ / เดือน — ยอดใช้ = เจ้าหนี้ที่ครบกำหนดในรอบนั้น
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Button, DatePicker, Form, InputNumber, Modal, Progress, Radio, Space, Table, Tag } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime, day, isoDay, money, PERIOD } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { SupplierSelect, useSuppliers } from "@/app/lib/pif/pickers";

export default function BudgetsPage() {
  const api = usePif();
  const { can } = usePerms("finance");
  const { byId } = useSuppliers();
  const [at, setAt] = useState<any>(dayjs());
  const usage = useLoad<any[]>(() => (api.ready ? api.finance.get("/budgets/usage", { params: { at: isoDay(at) } }) : null), [api, at]);
  const history = useLoad<any[]>(() => (api.ready ? api.finance.get("/budgets") : null), [api]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const scope = Form.useWatch("scope", form);

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.finance.put("/budgets", { ...v, effectiveFrom: isoDay(v.effectiveFrom) }), tr("ตั้งงบแล้ว"))) {
      setOpen(false);
      usage.reload();
      history.reload();
    }
  };
  const who = (b: any) => (b.scope === "all" ? tr("ทุกบริษัท") : byId[b.supplierId]?.name || tr("บริษัท"));

  return (
    <div>
      <PageCard
        title={tr("งบเงินสด")}
        extra={can("budget.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.setFieldsValue({ scope: "all", period: "month", effectiveFrom: dayjs() }); setOpen(true); }}>{tr("ตั้งงบ")}</Button>}
      >
        <Space>{tr("ดูรอบที่มีวันที่")}{" "}<DatePicker format="DD/MM/YYYY" value={at} onChange={(v) => setAt(v || dayjs())} allowClear={false} />
        </Space>
      </PageCard>
      <PageCard title={tr("การใช้งบ")}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          loading={usage.loading}
          dataSource={usage.data || []}
          pagination={false}
          columns={[
            { title: tr("งบของ"), render: (_, b: any) => who(b) },
            { title: tr("รอบ"), render: (_, b: any) => `${PERIOD[b.period]} ${day(b.from)} – ${day(b.to)}` },
            { title: tr("งบ"), dataIndex: "amount", align: "right", render: money },
            { title: tr("ใช้ (ครบกำหนดในรอบ)"), dataIndex: "used", align: "right", render: money },
            { title: tr("เหลือ"), dataIndex: "left", align: "right", render: (v, b: any) => <span style={{ color: b.over ? "#cf1322" : undefined }}>{money(v)}</span> },
            {
              title: "",
              width: 220,
              render: (_, b: any) => {
                const pct = Number(b.amount) ? Math.round((b.used / Number(b.amount)) * 100) : 0;
                return <Progress percent={Math.min(100, pct)} status={b.over ? "exception" : "normal"} format={() => `${pct}%`} />;
              },
            },
            { title: "", render: (_, b: any) => b.over && <Tag color="red">{tr("เกินงบ")}</Tag> },
          ]}
        />
      </PageCard>
      <PageCard title={tr("ประวัติการตั้งงบ")}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          size="small"
          loading={history.loading}
          dataSource={history.data || []}
          columns={[
            { title: tr("งบของ"), render: (_, b: any) => who(b) },
            { title: tr("รอบ"), dataIndex: "period", render: (v) => PERIOD[v] },
            { title: tr("งบ"), dataIndex: "amount", align: "right", render: money },
            { title: tr("เริ่มใช้"), dataIndex: "effectiveFrom", render: day },
            { title: tr("ตั้งโดย"), render: (_, b: any) => `${b.updatedBy} · ${dateTime(b.updatedAt)}` },
          ]}
        />
      </PageCard>

      <Modal title={tr("ตั้งงบเงินสด")} open={open} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="scope" label={tr("งบของ")}>
            <Radio.Group optionType="button" options={[{ value: "all", label: tr("ทุกบริษัทรวมกัน") }, { value: "supplier", label: tr("รายบริษัท") }]} />
          </Form.Item>
          {scope === "supplier" && (
            <Form.Item name="supplierId" label={tr("บริษัท")} rules={[{ required: true, message: tr("เลือกบริษัท") }]}>
              <SupplierSelect activeOnly={false} />
            </Form.Item>
          )}
          <Form.Item name="period" label={tr("รอบ")}>
            <Radio.Group optionType="button" options={Object.entries(PERIOD).map(([k, v]) => ({ value: k, label: v }))} />
          </Form.Item>
          <Space>
            <Form.Item name="amount" label={tr("งบ (บาท)")} rules={[{ required: true, message: tr("ใส่งบ") }]}>
              <InputNumber min={0} style={{ width: 200 }} />
            </Form.Item>
            <Form.Item name="effectiveFrom" label={tr("เริ่มใช้")}>
              <DatePicker format="DD/MM/YYYY" />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
