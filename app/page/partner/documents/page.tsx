"use client";
// เอกสาร / สัญญาของบริษัท (R19-C1: ที่เก็บเอกสาร ไม่มีเตือนวันหมด) — ผู้แทนแนบมา (รอรับทราบ = กระดิ่ง) หรือร้านแนบเอง · ซ่อน = ผู้แทนไม่เห็น
import { run, useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { tr } from "@/app/lib/pif/i18n";
import { dateTime } from "@/app/lib/pif/labels";
import { PageCard } from "@/app/lib/pif/page-card";
import { AuthFile } from "@/app/lib/pif/partner-files";
import { SupplierSelect } from "@/app/lib/pif/pickers";
import { CheckOutlined, EditOutlined, EyeInvisibleOutlined, EyeOutlined, FileAddOutlined, UploadOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Form, Image, Input, Modal, Select, Space, Switch, Table, Tag, Typography, Upload, message } from "antd";
import dayjs from "dayjs";
import { useState } from "react";

const thDate = (d?: string | null) => (d ? dayjs(d).format("DD/MM/") + (dayjs(d).year() + 543) : "");

function Uploader({ files, setFiles }: { files: any[]; setFiles: (f: any[]) => void }) {
  const api = usePif();
  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const r = await run(api.partner.post("/files", fd, { headers: { "Content-Type": "multipart/form-data" } }));
    if (r) setFiles([...files, r]);
    return false;
  };
  return (
    <>
      <Upload accept="image/jpeg,image/png,image/webp,application/pdf" multiple showUploadList={false} beforeUpload={upload}><Button icon={<UploadOutlined />}>{tr("เลือกไฟล์ (PDF / รูป ไม่เกิน 10 MB)")}</Button></Upload>
      <div style={{ marginTop: 8 }}>{files.map((f) => <Tag key={f.id} closable onClose={() => setFiles(files.filter((x) => x.id !== f.id))}>{f.filename}</Tag>)}</div>
    </>
  );
}

export default function Page() {
  const api = usePif();
  const { can } = usePerms("partner");
  const [supplierId, setSupplierId] = useState<string>();
  const [kind, setKind] = useState<string>();
  const [q, setQ] = useState("");
  const [inactive, setInactive] = useState(false);
  const [editing, setEditing] = useState<any>(null); // {} = ใหม่
  const [version, setVersion] = useState<any>(null);
  const [files, setFiles] = useState<any[]>([]);
  const [form] = Form.useForm();
  const list = useLoad<{ kinds: Record<string, string>; rows: any[] }>(() => (api.ready ? api.partner.get("/documents", { params: { supplierId, kind, q: q || undefined, inactive: inactive ? 1 : undefined } }) : null), [api, supplierId, kind, q, inactive]);
  const kinds = list.data?.kinds || {};
  const rows = list.data?.rows || [];
  const unseen = rows.filter((d) => !d.staffSeen);
  const manage = can("partner.document.manage");
  const openEdit = (d: any) => {
    setEditing(d);
    setFiles([]);
    form.resetFields();
    form.setFieldsValue(d.id ? { ...d, range: [d.startDate ? dayjs(d.startDate) : null, d.endDate ? dayjs(d.endDate) : null] } : { kind: "volume_contract" });
  };
  const save = async (v: any) => {
    const body = { ...v, startDate: v.range?.[0]?.format("YYYY-MM-DD") || null, endDate: v.range?.[1]?.format("YYYY-MM-DD") || null, range: undefined };
    if (!editing.id && !files.length) return message.warning(tr("แนบไฟล์อย่างน้อย 1 ไฟล์"));
    const ok = editing.id ? await run(api.partner.patch(`/documents/${editing.id}`, body), tr("บันทึกแล้ว")) : await run(api.partner.post("/documents", { ...body, fileIds: files.map((f) => f.id) }), tr("แนบเอกสารแล้ว"));
    if (ok) { setEditing(null); list.reload(); }
  };
  const addVersion = async () => {
    if (!files.length) return message.warning(tr("แนบไฟล์อย่างน้อย 1 ไฟล์"));
    if (await run(api.partner.post(`/documents/${version.id}/files`, { fileIds: files.map((f) => f.id) }), tr("แนบฉบับใหม่แล้ว"))) { setVersion(null); list.reload(); }
  };
  const seen = async (ids: string[]) => { if (await run(api.partner.post("/documents/seen", { ids }), tr("รับทราบแล้ว"))) list.reload(); };
  const toggle = async (d: any) => { if (await run(api.partner.patch(`/documents/${d.id}`, { active: !d.active }), d.active ? tr("ซ่อนแล้ว — ผู้แทนไม่เห็น") : tr("เปิดแล้ว"))) list.reload(); };
  return (
    <PageCard title={tr("เอกสาร / สัญญาผู้แทน")} extra={manage && <Button type="primary" icon={<FileAddOutlined />} onClick={() => openEdit({})}>{tr("แนบเอกสาร")}</Button>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <div style={{ width: 280 }}><SupplierSelect allowClear activeOnly={false} value={supplierId} onChange={setSupplierId} /></div>
        <Select allowClear placeholder={tr("ทุกชนิด")} value={kind} onChange={setKind} style={{ width: 200 }} options={Object.entries(kinds).map(([k, l]) => ({ value: k, label: tr(l) }))} />
        <Input.Search allowClear placeholder={tr("ค้นชื่อ / เลขที่ / บริษัท")} onSearch={setQ} style={{ width: 240 }} />
        <span><Switch size="small" checked={inactive} onChange={setInactive} /> {tr("แสดงที่ซ่อน")}</span>
      </Space>
      {unseen.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={tr("ผู้แทนแนบเอกสารใหม่ {0} รายการ", unseen.length)} action={<Button size="small" icon={<CheckOutlined />} onClick={() => seen(unseen.map((d) => d.id))}>{tr("รับทราบทั้งหมด")}</Button>} />}
      <Table scroll={{ x: "max-content" }}
        size="small" rowKey="id" loading={list.loading} dataSource={rows}
        rowClassName={(d) => (!d.active ? "opacity-50" : "")}
        columns={[
          { title: tr("บริษัท"), dataIndex: "supplierName" },
          { title: tr("เอกสาร"), render: (_: any, d: any) => <><b>{d.title}</b> {!d.staffSeen && <Tag color="orange">{tr("ใหม่")}</Tag>}{!d.active && <Tag>{tr("ซ่อน")}</Tag>}<div style={{ fontSize: 12, color: "#888" }}>{tr(d.kindLabel)}{d.docNo ? ` · ${tr("เลขที่")} ${d.docNo}` : ""}{d.startDate || d.endDate ? ` · ${thDate(d.startDate) || "…"} – ${thDate(d.endDate) || "…"}` : ""}</div>{d.note && <div style={{ fontSize: 12 }}>{d.note}</div>}</> },
          { title: tr("ไฟล์ (ล่าสุดก่อน)"), render: (_: any, d: any) => <Image.PreviewGroup><Space wrap size={4}>{d.files.map((f: any) => <AuthFile key={f.id} f={f} size={48} />)}</Space></Image.PreviewGroup> },
          { title: tr("แนบโดย"), render: (_: any, d: any) => <>{d.source === "rep" ? <Tag color="purple">{tr("ผู้แทน")}</Tag> : <Tag color="blue">{tr("ร้าน")}</Tag>}<div style={{ fontSize: 12, color: "#888" }}>{d.createdBy} · {dateTime(d.createdAt)}</div></> },
          {
            title: "", render: (_: any, d: any) => (
              <Space wrap size={4}>
                {!d.staffSeen && <Button size="small" onClick={() => seen([d.id])}>{tr("รับทราบ")}</Button>}
                {manage && <Button size="small" icon={<UploadOutlined />} onClick={() => { setFiles([]); setVersion(d); }}>{tr("ฉบับใหม่")}</Button>}
                {manage && <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(d)} />}
                {manage && <Button size="small" icon={d.active ? <EyeInvisibleOutlined /> : <EyeOutlined />} onClick={() => toggle(d)} title={d.active ? tr("ซ่อน (ผู้แทนไม่เห็น)") : tr("เปิด")} />}
              </Space>
            ),
          },
        ]}
      />
      <Modal open={!!editing} title={editing?.id ? tr("แก้ข้อมูลเอกสาร") : tr("แนบเอกสาร / สัญญา")} onCancel={() => setEditing(null)} onOk={() => form.submit()} okText={tr("บันทึก")} width={600} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={save}>
          {!editing?.id && <Form.Item name="supplierId" label={tr("บริษัท")} rules={[{ required: true, message: tr("เลือกบริษัท") }]}><SupplierSelect /></Form.Item>}
          <Form.Item name="kind" label={tr("ชนิด")} rules={[{ required: true }]}><Select options={Object.entries(kinds).map(([k, l]) => ({ value: k, label: tr(l) }))} /></Form.Item>
          <Form.Item name="title" label={tr("ชื่อเอกสาร")} rules={[{ required: true, message: tr("ใส่ชื่อเอกสาร") }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="docNo" label={tr("เลขที่เอกสาร")}><Input maxLength={80} /></Form.Item>
          <Form.Item name="range" label={tr("ช่วงที่มีผล")}><DatePicker.RangePicker allowEmpty={[true, true]} format="DD/MM/YYYY" style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
          {!editing?.id && <Form.Item label={tr("ไฟล์")} required><Uploader files={files} setFiles={setFiles} /></Form.Item>}
        </Form>
      </Modal>
      <Modal open={!!version} title={tr("แนบฉบับใหม่: {0}", version?.title || "")} onCancel={() => setVersion(null)} onOk={addVersion} okText={tr("บันทึก")} destroyOnClose>
        <Typography.Paragraph type="secondary">{tr("ฉบับเดิมยังเก็บไว้")}</Typography.Paragraph>
        <Uploader files={files} setFiles={setFiles} />
      </Modal>
    </PageCard>
  );
}
