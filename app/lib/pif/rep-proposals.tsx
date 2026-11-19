"use client";
// ผู้แทน (ไม่ต้อง login) เสนอโปรโมชั่น / กิมมิกส่งเสริมการขายให้ร้าน + แนบรูป/เอกสาร — ใช้ในลิงก์ PO / ดีล / ดูสต๊อก
import { Alert, Button, Card, DatePicker, Form, Input, message, Radio, Select, Space, Table, Tag } from "antd";
import axios from "axios";
import dayjs from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { FilePicker, FileTags } from "./attachments";
import { dateTime, day } from "./labels";

const api = axios.create({ baseURL: "/svc/purchasing/public" });
const err = (e: any) => e?.response?.data?.message || "เกิดข้อผิดพลาด";
const STATUS: Record<string, [string, string]> = { pending: ["รอร้านตรวจ", "orange"], approved: ["ร้านรับไว้แล้ว", "green"], rejected: ["ร้านไม่รับ", "red"] };
const KIND: Record<string, string> = { promotion: "โปรโมชั่น", gimmick: "กิมมิกส่งเสริมการขาย", other: "อื่น ๆ" };

export function RepProposalCard({ token, poOptions, proIds, names, initial }: { token: string; poOptions?: { id: string; no: string }[]; proIds: string[]; names: Record<string, string>; initial?: any[] }) {
  const [form] = Form.useForm();
  const [files, setFiles] = useState<{ id: string; mime: string; name: string }[]>([]);
  const [list, setList] = useState<any[]>(initial || []);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.get(`/rep-proposals/${token}`).then((r) => setList(r.data)).catch(() => undefined);
  }, [token]);
  useEffect(() => { if (!initial) load(); }, [initial, load]);
  useEffect(() => { if (initial) setList(initial); }, [initial]);

  const send = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      await api.post(`/rep-proposals/${token}`, {
        kind: v.kind,
        title: v.title,
        detail: v.detail,
        proIds: v.proIds || [],
        startDate: v.range?.[0]?.format("YYYY-MM-DD"),
        endDate: v.range?.[1]?.format("YYYY-MM-DD"),
        poId: v.poId,
        fileIds: files.map((f) => f.id),
      });
      message.success("ส่งข้อเสนอให้ร้านตรวจแล้ว");
      form.resetFields();
      setFiles([]);
      load();
    } catch (e) {
      message.error(err(e));
    }
    setBusy(false);
  };

  return (
    <Card title="เสนอโปรโมชั่น / กิมมิกส่งเสริมการขายให้ร้าน" style={{ marginBottom: 12 }}>
      <Alert style={{ marginBottom: 12 }} type="info" showIcon message="เสนอรายการพิเศษที่บริษัทอยากให้ร้านจัดโปรให้ลูกค้า หรือกิมมิกที่ช่วยส่งเสริมการขาย (เช่น ของแถม ชิงโชค ป้าย) แนบรูป/เอกสารได้ — ร้านตรวจแล้วจะแจ้งผลในหน้านี้" />
      <Form form={form} layout="vertical" initialValues={{ kind: "promotion" }}>
        <Form.Item name="kind" label="ประเภท"><Radio.Group optionType="button" options={Object.entries(KIND).map(([value, label]) => ({ value, label }))} /></Form.Item>
        <Form.Item name="title" label="หัวข้อ" rules={[{ required: true, message: "ใส่หัวข้อ" }]}><Input maxLength={200} placeholder="เช่น ซื้อครบ 5 ลัง แถมกระเป๋าผ้า" /></Form.Item>
        <Form.Item name="detail" label="รายละเอียด / เงื่อนไข"><Input.TextArea rows={3} maxLength={4000} /></Form.Item>
        {!!poOptions?.length && (
          <Form.Item name="poId" label="เกี่ยวกับใบสั่งซื้อ (ถ้ามี — เสนอผ่านใบยืนยัน PO)" style={{ maxWidth: 360 }}>
            <Select allowClear options={poOptions.map((p) => ({ value: p.id, label: p.no }))} placeholder="ไม่ระบุ" />
          </Form.Item>
        )}
        <Space wrap align="start">
          <Form.Item name="range" label="ช่วงเวลา (ถ้ามี)"><DatePicker.RangePicker disabledDate={(d) => d.isBefore(dayjs().subtract(1, "day"))} /></Form.Item>
          <Form.Item name="proIds" label="สินค้าที่เกี่ยวข้อง (ถ้ามี)" style={{ minWidth: 320 }}>
            <Select mode="multiple" allowClear showSearch optionFilterProp="label" options={proIds.map((p) => ({ value: p, label: `${names[p] || p} (${p})` }))} placeholder="เลือกจากสินค้าในแผนกของคุณ" />
          </Form.Item>
        </Space>
        <Space wrap>
          <FilePicker publicToken={token} label="แนบรูป / เอกสาร" onUploaded={(f) => setFiles((x) => [...x, ...f])} />
          <FileTags files={files} />
          <Button type="primary" loading={busy} onClick={send}>ส่งให้ร้านตรวจ</Button>
        </Space>
      </Form>
      {list.length > 0 && (
        <Table
          style={{ marginTop: 16 }}
          rowKey="id"
          size="small"
          pagination={{ pageSize: 5 }}
          dataSource={list}
          columns={[
            { title: "เมื่อ", dataIndex: "createdAt", render: dateTime },
            { title: "ประเภท", dataIndex: "kind", render: (v) => KIND[v] || v },
            { title: "หัวข้อ", dataIndex: "title" },
            { title: "ช่วง", render: (_, r: any) => (r.startDate || r.endDate ? `${day(r.startDate)} – ${day(r.endDate)}` : "-") },
            { title: "ผล", render: (_, r: any) => <><Tag color={STATUS[r.status]?.[1]}>{STATUS[r.status]?.[0] || r.status}</Tag>{r.reason && <div style={{ color: r.status === "rejected" ? "#cf1322" : "#666" }}>{r.reason}</div>}</> },
          ]}
        />
      )}
    </Card>
  );
}
