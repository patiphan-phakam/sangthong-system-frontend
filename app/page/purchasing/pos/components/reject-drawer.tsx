"use client";
// ไม่รับ / ตีกลับ ตอนของมาส่ง — ไม่เข้าสต๊อก ไม่ตั้งหนี้; เลือกให้ผู้แทนส่งใหม่ หรือปิดยอดค้าง
import { Button, Drawer, Form, Input, InputNumber, Radio, Select, Space, Switch, Table, Typography } from "antd";
import { useMemo, useState } from "react";
import { PhotoUpload } from "@/app/lib/pif/returns-ui";
import { run, useLoad, usePif } from "@/app/lib/pif/api";
import { qty } from "@/app/lib/pif/labels";
import { remaining } from "./receive-drawer";

export function RejectDrawer({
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
  const { data: reasons } = useLoad<any[]>(() => (api.ready && open ? api.purchasing.get("/reject-reasons") : null), [api, open]);
  const lines = useMemo(() => (po?.lines || []).filter((l: any) => !l.closed && remaining(l) > 0), [po]);
  const whole = Form.useWatch("whole", form);

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = {
      whole: !!v.whole,
      invoiceNo: v.invoiceNo,
      photos: (v.photos || []).map((fileId: string) => ({ fileId, kind: "reject" })),
      lines: lines
        .map((l: any) => {
          const x = v.lines?.[l.id] || {};
          const unitNum = Number(l.unitNum) || 1;
          const q = v.whole ? remaining(l) : (Number(x.qty) || 0) * unitNum;
          return { poLineId: l.id, qtyBase: q, reasonCode: v.whole ? v.reasonCode : x.reasonCode, after: v.whole ? v.after : x.after, note: v.whole ? v.note : x.note };
        })
        .filter((x: any) => x.qtyBase > 0),
    };
    if (!body.lines.length) return;
    setSaving(true);
    const r = await run<any>(api.purchasing.post(`/pos/${po.id}/rejections`, body), "บันทึกไม่รับ/ตีกลับแล้ว");
    setSaving(false);
    if (r) {
      form.resetFields();
      onDone();
    }
  };

  const reasonOptions = (reasons || []).map((r) => ({ value: r.code, label: r.label }));
  const afterOptions = [
    { value: "redeliver", label: "ให้ส่งใหม่" },
    { value: "close", label: "ปิดยอดค้าง" },
  ];

  return (
    <Drawer
      title={`ไม่รับ / ตีกลับ ${po?.no || ""}`}
      width="min(1000px, 100vw)"
      open={open}
      onClose={onClose}
      destroyOnClose
      extra={
        <Button danger type="primary" loading={saving} onClick={submit}>
          บันทึกไม่รับ
        </Button>
      }
    >
      <Form form={form} layout="vertical" initialValues={{ whole: false, after: "redeliver" }} preserve={false}>
        <Space wrap align="end">
          <Form.Item name="whole" label="ไม่รับทั้งใบ" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="invoiceNo" label="เลขที่ใบส่งของ (ถ้ามี)">
            <Input style={{ width: 220 }} />
          </Form.Item>
        </Space>
        {whole ? (
          <Space wrap>
            <Form.Item name="reasonCode" label="เหตุผล" rules={[{ required: true, message: "เลือกเหตุผล" }]}>
              <Select style={{ width: 200 }} options={reasonOptions} />
            </Form.Item>
            <Form.Item name="after" label="หลังจากนี้">
              <Radio.Group options={afterOptions} optionType="button" />
            </Form.Item>
            <Form.Item name="note" label="หมายเหตุ">
              <Input style={{ width: 300 }} />
            </Form.Item>
          </Space>
        ) : (
          <Table
            rowKey="id"
            size="small"
            pagination={false}
            dataSource={lines}
            columns={[
              {
                title: "สินค้า",
                render: (_, l: any) => (
                  <>
                    <div>{names[l.proId] || l.proId}</div>
                    <Typography.Text type="secondary">
                      ค้าง {qty(remaining(l) / (Number(l.unitNum) || 1))} {l.unitName}
                    </Typography.Text>
                  </>
                ),
              },
              {
                title: "ไม่รับ (หน่วยซื้อ)",
                render: (_, l: any) => (
                  <Form.Item name={["lines", l.id, "qty"]} style={{ margin: 0 }}>
                    <InputNumber min={0} style={{ width: 100 }} />
                  </Form.Item>
                ),
              },
              {
                title: "เหตุผล",
                render: (_, l: any) => (
                  <Form.Item name={["lines", l.id, "reasonCode"]} style={{ margin: 0 }}>
                    <Select style={{ width: 160 }} options={reasonOptions} placeholder="เลือก" />
                  </Form.Item>
                ),
              },
              {
                title: "หลังจากนี้",
                render: (_, l: any) => (
                  <Form.Item name={["lines", l.id, "after"]} initialValue="redeliver" style={{ margin: 0 }}>
                    <Radio.Group options={afterOptions} optionType="button" size="small" />
                  </Form.Item>
                ),
              },
              {
                title: "หมายเหตุ",
                render: (_, l: any) => (
                  <Form.Item name={["lines", l.id, "note"]} style={{ margin: 0 }}>
                    <Input />
                  </Form.Item>
                ),
              },
            ]}
          />
        )}
        <Form.Item name="photos" label="รูปของที่ไม่รับ / ใบส่งของ" style={{ marginTop: 12 }}><PhotoUpload service="purchasing" /></Form.Item>
      </Form>
    </Drawer>
  );
}
