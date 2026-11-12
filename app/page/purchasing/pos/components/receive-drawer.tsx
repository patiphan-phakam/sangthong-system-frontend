"use client";
// รับสินค้าตาม PO — กรอกตามหน่วยซื้อ ส่ง API เป็นหน่วยย่อย
// รายการที่ต่างจาก PO ต้องใส่เหตุผล; ของเกิน/ราคาสูงกว่า/อายุสั้น ระบบพักไว้รอผู้อนุมัติ
import { AutoComplete, Button, Checkbox, DatePicker, Drawer, Form, Input, InputNumber, message, Space, Switch, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { money, qty } from "@/app/lib/pif/labels";
import { PhotoUpload } from "@/app/lib/pif/returns-ui";

export function remaining(l: any) {
  return l.closed ? 0 : Math.max(0, Number(l.qtyBase) + Number(l.freeBase) - Number(l.receivedBase));
}

export function ReceiveDrawer({
  po,
  names,
  open,
  onClose,
  onDone,
}: {
  po: any;
  names: Record<string, string>;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const api = usePif();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const { data: locations } = useLoad<any[]>(() => (api.ready && open ? api.inventory.get("/locations") : null), [api, open]);
  const lines = useMemo(() => (po?.lines || []).filter((l: any) => !l.closed && remaining(l) > 0), [po]);
  const values = Form.useWatch("lines", form) || {};
  const minExp = po?.supplier?.minExpiryMonths ?? 0;

  const initial = useMemo(
    () => ({
      vat: po?.supplier?.vat !== false,
      lines: Object.fromEntries(
        lines.map((l: any) => [
          l.id,
          { qty: remaining(l) / (Number(l.unitNum) || 1), price: Math.round(Number(l.netPrice) * Number(l.unitNum) * 100) / 100 },
        ])
      ),
    }),
    [lines, po]
  );

  // ความต่างที่ต้องใส่เหตุผล (แสดงให้เห็นก่อนกดบันทึก — ระบบตรวจซ้ำอีกครั้ง)
  const diff = (l: any) => {
    const v = values[l.id] || {};
    const unitNum = Number(l.unitNum) || 1;
    const q = (Number(v.qty) || 0) * unitNum;
    if (!q) return [];
    const out: { t: string; approve: boolean }[] = [];
    const rem = remaining(l);
    if (q < rem) out.push({ t: v.closeRest ? "ของขาด (ปิดยอดค้าง)" : "ของขาด", approve: false });
    if (q > rem) out.push({ t: "ของเกิน", approve: true });
    const p = (Number(v.price) || 0) / unitNum;
    if (p < Number(l.netPrice) - 0.005) out.push({ t: "ราคาต่ำกว่า PO", approve: false });
    if (p > Number(l.netPrice) + 0.005) out.push({ t: "ราคาสูงกว่า PO", approve: true });
    if (v.exp && minExp && dayjs(v.exp).diff(dayjs(), "month", true) < minExp) out.push({ t: `อายุสั้นกว่า ${minExp} เดือน`, approve: true });
    return out;
  };

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = {
      invoiceNo: v.invoiceNo,
      vat: v.vat,
      lines: lines
        .map((l: any) => {
          const x = v.lines?.[l.id] || {};
          const unitNum = Number(l.unitNum) || 1;
          return {
            poLineId: l.id,
            qtyBase: (Number(x.qty) || 0) * unitNum,
            unitPrice: Math.round(((Number(x.price) || 0) / unitNum) * 10000) / 10000,
            lotNo: x.lot,
            expDate: x.exp ? dayjs(x.exp).format("YYYY-MM-DD") : undefined,
            locationCode: x.location,
            reason: x.reason,
            closeRest: !!x.closeRest,
          };
        })
        .filter((x: any) => x.qtyBase > 0 || x.closeRest),
      photos: [
        ...(v.photoInvoice || []).map((fileId: string) => ({ fileId, kind: "invoice" })),
        ...(v.photoProduct || []).map((fileId: string) => ({ fileId, kind: "product" })),
        ...(v.photoLocation || []).map((fileId: string) => ({ fileId, kind: "location" })),
      ],
    };
    if (!body.lines.length) return;
    setSaving(true);
    const r = await run<any>(api.purchasing.post(`/pos/${po.id}/receipts`, body));
    setSaving(false);
    if (!r) return;
    const parts = [];
    if (r.receipt) parts.push(`รับเข้าแล้ว ${r.receipt.no}`);
    if (r.held) parts.push(`${r.held} รายการพักรอผู้อนุมัติ`);
    message.success(parts.join(" · ") || "บันทึกแล้ว");
    form.resetFields();
    onDone();
  };

  const need = (l: any) => !!(values[l.id]?.qty > 0);

  return (
    <Drawer
      title={`รับสินค้า ${po?.no || ""}`}
      width="min(1250px, 100vw)"
      open={open}
      onClose={onClose}
      destroyOnClose
      extra={
        <Button type="primary" loading={saving} onClick={submit}>
          ยืนยันรับสินค้า
        </Button>
      }
    >
      <Form form={form} layout="vertical" initialValues={initial} preserve={false}>
        <Space wrap>
          <Form.Item name="invoiceNo" label="เลขที่ Invoice / ใบส่งของ" rules={[{ required: true, message: "ใส่เลขที่ Invoice" }]}>
            <Input style={{ width: 260 }} />
          </Form.Item>
          <Form.Item name="vat" label="มี VAT" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Typography.Text type="secondary">อายุสินค้าขั้นต่ำของผู้ขายนี้ {minExp} เดือน</Typography.Text>
        </Space>
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          dataSource={lines}
          scroll={{ x: 1150 }}
          columns={[
            {
              title: "สินค้า",
              width: 220,
              render: (_, l: any) => (
                <>
                  <div>{names[l.proId] || l.proId}</div>
                  <Typography.Text type="secondary">
                    ค้าง {qty(remaining(l) / (Number(l.unitNum) || 1))} {l.unitName} · PO {money(Number(l.netPrice) * Number(l.unitNum))}
                  </Typography.Text>
                </>
              ),
            },
            {
              title: "รับ (หน่วยซื้อ)",
              width: 110,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "qty"]} style={{ margin: 0 }}>
                  <InputNumber min={0} style={{ width: 95 }} />
                </Form.Item>
              ),
            },
            {
              title: "ราคา/หน่วย ตาม Invoice",
              width: 130,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "price"]} style={{ margin: 0 }}>
                  <InputNumber min={0} style={{ width: 115 }} />
                </Form.Item>
              ),
            },
            {
              title: "ล็อต",
              width: 120,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "lot"]} rules={[{ required: need(l), message: "ใส่ล็อต" }]} style={{ margin: 0 }}>
                  <Input style={{ width: 105 }} />
                </Form.Item>
              ),
            },
            {
              title: "วันหมดอายุ",
              width: 140,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "exp"]} rules={[{ required: need(l), message: "ใส่วันหมดอายุ" }]} style={{ margin: 0 }}>
                  <DatePicker format="DD/MM/YYYY" style={{ width: 130 }} />
                </Form.Item>
              ),
            },
            {
              title: "จุดวาง",
              width: 130,
              render: (_, l: any) => (
                <Form.Item name={["lines", l.id, "location"]} rules={[{ required: need(l), message: "ใส่จุดวาง" }]} style={{ margin: 0 }}>
                  <AutoComplete
                    style={{ width: 115 }}
                    options={(locations || []).filter((x) => x.code !== "UNASSIGNED").map((x) => ({ value: x.code }))}
                    filterOption={(i, o) => String(o?.value).toUpperCase().includes(i.toUpperCase())}
                  />
                </Form.Item>
              ),
            },
            {
              title: "ความต่าง / เหตุผล",
              render: (_, l: any) => {
                const d = diff(l);
                return (
                  <>
                    {d.map((x) => (
                      <Tag key={x.t} color={x.approve ? "red" : "orange"}>
                        {x.t}
                        {x.approve ? " · รออนุมัติ" : ""}
                      </Tag>
                    ))}
                    <Form.Item name={["lines", l.id, "reason"]} rules={[{ required: d.length > 0, message: "ต่างจาก PO ต้องใส่เหตุผล" }]} style={{ margin: "4px 0 0" }}>
                      <Input placeholder={d.length ? "เหตุผล (บังคับ)" : "เหตุผล"} />
                    </Form.Item>
                    <Form.Item name={["lines", l.id, "closeRest"]} valuePropName="checked" style={{ margin: 0 }}>
                      <Checkbox>ผู้แทนไม่ส่งส่วนที่ขาดแล้ว (ปิดยอดค้าง)</Checkbox>
                    </Form.Item>
                  </>
                );
              },
            },
          ]}
        />
        <Space wrap align="start" style={{ marginTop: 12 }}>
          <Form.Item name="photoInvoice" label="รูป Invoice / ใบส่งของ"><PhotoUpload service="purchasing" /></Form.Item>
          <Form.Item name="photoProduct" label="รูปสินค้า"><PhotoUpload service="purchasing" /></Form.Item>
          <Form.Item name="photoLocation" label="รูปจุดวาง"><PhotoUpload service="purchasing" /></Form.Item>
        </Space>
      </Form>
    </Drawer>
  );
}
