"use client";
// ผู้แทน (ไม่ต้อง login) เสนอโปรโมชั่น / กิมมิกส่งเสริมการขายให้ร้าน + แนบรูป/เอกสาร — ใช้ในลิงก์ PO / ดีล / ดูสต๊อก
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { Alert, Button, Card, DatePicker, Form, Input, message, Radio, Select, Space, Table, Tag } from "antd";
import axios from "axios";
import dayjs from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { FilePicker, FileTags } from "./attachments";
import { dateTime, day } from "./labels";

const api = axios.create({ baseURL: "/svc/purchasing/public" });
const err = (e: any) => trMsg(e?.response?.data?.message) || tr("เกิดข้อผิดพลาด");
const STATUS: Record<string, [string, string]> = { pending: [tr("รอร้านตรวจ"), "orange"], approved: [tr("ร้านรับไว้แล้ว"), "green"], rejected: [tr("ร้านไม่รับ"), "red"] };
const KIND: Record<string, string> = { promotion: tr("โปรโมชั่น"), gimmick: tr("กิมมิกส่งเสริมการขาย"), other: tr("อื่น ๆ") };

export function RepProposalCard({ token, poOptions, proIds, names, initial, onSent }: { token: string; poOptions?: { id: string; no: string }[]; proIds: string[]; names: Record<string, string>; initial?: any[]; onSent?: () => void }) {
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
      message.success(tr("ส่งข้อเสนอให้ร้านตรวจแล้ว"));
      form.resetFields();
      setFiles([]);
      load();
      onSent?.();
    } catch (e) {
      message.error(err(e));
    }
    setBusy(false);
  };

  return (
    <Card title={tr("เสนอโปรโมชั่น / กิมมิกส่งเสริมการขายให้ร้าน")} style={{ marginBottom: 12 }}>
      <Alert style={{ marginBottom: 12 }} type="info" showIcon message={tr("เสนอรายการพิเศษที่บริษัทอยากให้ร้านจัดโปรให้ลูกค้า หรือกิมมิกที่ช่วยส่งเสริมการขาย (เช่น ของแถม ชิงโชค ป้าย) แนบรูป/เอกสารได้ — ร้านตรวจแล้วจะแจ้งผลในหน้านี้")} />
      <Form form={form} layout="vertical" initialValues={{ kind: "promotion" }}>
        <Form.Item name="kind" label={tr("ประเภท")}><Radio.Group optionType="button" options={Object.entries(KIND).map(([value, label]) => ({ value, label }))} /></Form.Item>
        <Form.Item name="title" label={tr("หัวข้อ")} rules={[{ required: true, message: tr("ใส่หัวข้อ") }]}><Input maxLength={200} placeholder={tr("เช่น ซื้อครบ 5 ลัง แถมกระเป๋าผ้า")} /></Form.Item>
        <Form.Item name="detail" label={tr("รายละเอียด / เงื่อนไข")}><Input.TextArea rows={3} maxLength={4000} /></Form.Item>
        {!!poOptions?.length && (
          <Form.Item name="poId" label={tr("เกี่ยวกับใบสั่งซื้อ (ถ้ามี — เสนอผ่านใบยืนยัน PO)")} style={{ maxWidth: 360 }}>
            <Select allowClear options={poOptions.map((p) => ({ value: p.id, label: p.no }))} placeholder={tr("ไม่ระบุ")} />
          </Form.Item>
        )}
        <Space wrap align="start">
          <Form.Item name="range" label={tr("ช่วงเวลา (ถ้ามี)")}><DatePicker.RangePicker disabledDate={(d) => d.isBefore(dayjs().subtract(1, "day"))} /></Form.Item>
          <Form.Item name="proIds" label={tr("สินค้าที่เกี่ยวข้อง (ถ้ามี)")} style={{ minWidth: 320 }}>
            <Select mode="multiple" allowClear showSearch optionFilterProp="label" options={proIds.map((p) => ({ value: p, label: `${names[p] || p} (${p})` }))} placeholder={tr("เลือกจากสินค้าในแผนกของคุณ")} />
          </Form.Item>
        </Space>
        <Space wrap>
          <FilePicker publicToken={token} label={tr("แนบรูป / เอกสาร")} onUploaded={(f) => setFiles((x) => [...x, ...f])} />
          <FileTags files={files} />
          <Button type="primary" loading={busy} onClick={send}>{tr("ส่งให้ร้านตรวจ")}</Button>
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
            { title: tr("เมื่อ"), dataIndex: "createdAt", render: dateTime },
            { title: tr("ประเภท"), dataIndex: "kind", render: (v) => KIND[v] || v },
            { title: tr("หัวข้อ"), dataIndex: "title" },
            { title: tr("ช่วง"), render: (_, r: any) => (r.startDate || r.endDate ? `${day(r.startDate)} – ${day(r.endDate)}` : "-") },
            { title: tr("ผล"), render: (_, r: any) => <><Tag color={STATUS[r.status]?.[1]}>{STATUS[r.status]?.[0] || r.status}</Tag>{r.reason && <div style={{ color: r.status === "rejected" ? "#cf1322" : "#666" }}>{r.reason}</div>}</> },
          ]}
        />
      )}
    </Card>
  );
}
