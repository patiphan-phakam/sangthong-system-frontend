"use client";
// เอกสาร / สัญญาของบริษัท (R19-C1: ที่เก็บเอกสารอย่างเดียว ไม่มีเตือนวันหมด) — ผู้แทนเห็นเฉพาะบริษัทที่ผูก · แนบใหม่/แนบฉบับใหม่ได้ (ฉบับเก่าเก็บไว้)
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { dateTime } from "@/app/lib/pif/labels";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { FileStrip } from "@/app/lib/pif/rep-products";
import { DeleteOutlined, FileAddOutlined, FileProtectOutlined, InboxOutlined, ReloadOutlined, ShopOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Col, DatePicker, Empty, Form, Input, Modal, Row, Select, Skeleton, Typography, Upload, message } from "antd";
import dayjs from "dayjs";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { PartnerShell, useRepMe } from "../shell";
import { BRAND, PageHeader, Pill, Section } from "../ui";

const fileUrl = (id: string) => `/svc/partner/rep/files/${id}`;
const thDate = (d?: string | null) => (d ? dayjs(d).format("DD/MM/") + (dayjs(d).year() + 543) : "");

function useUploads() {
  const [files, setFiles] = useState<any[]>([]);
  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const r = await partnerApi.post("/files", fd);
      setFiles((f) => [...f, r.data]);
    } catch (e: any) {
      message.error(trMsg(e?.response?.data?.message) || tr("อัปโหลดไม่สำเร็จ"));
    }
    return false;
  };
  const box = (
    <>
      <Upload.Dragger accept="image/jpeg,image/png,image/webp,application/pdf" multiple showUploadList={false} beforeUpload={upload} disabled={files.length >= 10}>
        <p style={{ fontSize: 26, color: BRAND.primary, margin: 0 }}><InboxOutlined /></p>
        <p style={{ margin: 0 }}>{tr("แตะเพื่อถ่ายรูป/เลือกไฟล์ หรือลากมาวาง")}</p>
        <p style={{ margin: 0, fontSize: 12, color: BRAND.muted }}>{tr("PDF หรือรูป ไม่เกิน 10 MB ต่อไฟล์")}</p>
      </Upload.Dragger>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        {files.map((f) => (
          <div key={f.id} style={{ position: "relative" }}>
            <FileStrip files={[f]} url={fileUrl} />
            <Button size="small" shape="circle" danger icon={<DeleteOutlined />} onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))} style={{ position: "absolute", top: -6, right: -6 }} />
          </div>
        ))}
      </div>
    </>
  );
  return { files, setFiles, box };
}

function NewDoc({ open, kinds, onClose, onSaved }: { open: boolean; kinds: Record<string, string>; onClose: () => void; onSaved: () => void }) {
  const { me } = useRepMe();
  const [form] = Form.useForm();
  const up = useUploads();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ repId: me?.reps[0]?.repId, kind: "volume_contract" });
      up.setFiles([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const submit = async (v: any) => {
    if (!up.files.length) return message.warning(tr("แนบไฟล์อย่างน้อย 1 ไฟล์"));
    setBusy(true);
    try {
      await partnerApi.post("/documents", { ...v, startDate: v.range?.[0]?.format("YYYY-MM-DD"), endDate: v.range?.[1]?.format("YYYY-MM-DD"), range: undefined, fileIds: up.files.map((f) => f.id) });
      message.success(tr("แนบเอกสารแล้ว — ร้านจะได้รับแจ้งเตือน"));
      onSaved();
    } catch (e: any) {
      message.error(trMsg(e?.response?.data?.message) || tr("บันทึกไม่สำเร็จ"));
    }
    setBusy(false);
  };
  return (
    <Modal open={open} title={tr("แนบเอกสาร / สัญญา")} onCancel={onClose} onOk={() => form.submit()} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} confirmLoading={busy} width={620} destroyOnClose>
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item name="repId" label={tr("บริษัท")} rules={[{ required: true }]}>
          <Select options={me?.reps.map((r) => ({ value: r.repId, label: `${r.supplierName} · ${r.departmentName}` }))} />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={10}><Form.Item name="kind" label={tr("ชนิด")} rules={[{ required: true }]}><Select options={Object.entries(kinds).map(([k, l]) => ({ value: k, label: tr(l) }))} /></Form.Item></Col>
          <Col xs={24} md={14}><Form.Item name="title" label={tr("ชื่อเอกสาร")} rules={[{ required: true, message: tr("ใส่ชื่อเอกสาร") }]}><Input maxLength={200} placeholder={tr("เช่น สัญญารับยอดปี 2570")} /></Form.Item></Col>
          <Col xs={24} md={10}><Form.Item name="docNo" label={tr("เลขที่เอกสาร")}><Input maxLength={80} /></Form.Item></Col>
          <Col xs={24} md={14}><Form.Item name="range" label={tr("ช่วงที่มีผล")}><DatePicker.RangePicker style={{ width: "100%" }} allowEmpty={[true, true]} format="DD/MM/YYYY" /></Form.Item></Col>
        </Row>
        <Form.Item name="note" label={tr("หมายเหตุ")}><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
        <Form.Item label={tr("ไฟล์")} required>{up.box}</Form.Item>
      </Form>
    </Modal>
  );
}

function AddVersion({ doc, onClose, onSaved }: { doc: any | null; onClose: () => void; onSaved: () => void }) {
  const up = useUploads();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (doc) up.setFiles([]); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [doc]);
  const save = async () => {
    if (!up.files.length) return message.warning(tr("แนบไฟล์อย่างน้อย 1 ไฟล์"));
    setBusy(true);
    try {
      await partnerApi.post(`/documents/${doc.id}/files`, { fileIds: up.files.map((f) => f.id) });
      message.success(tr("แนบฉบับใหม่แล้ว"));
      onSaved();
    } catch (e: any) {
      message.error(trMsg(e?.response?.data?.message) || tr("บันทึกไม่สำเร็จ"));
    }
    setBusy(false);
  };
  return (
    <Modal open={!!doc} title={tr("แนบฉบับใหม่: {0}", doc?.title || "")} onCancel={onClose} onOk={save} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} confirmLoading={busy} destroyOnClose>
      <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>{tr("ฉบับเดิมยังเก็บไว้ ร้านจะเห็นฉบับใหม่อยู่บนสุด")}</Typography.Paragraph>
      {up.box}
    </Modal>
  );
}

function Documents() {
  const router = useRouter();
  const sp = useSearchParams();
  const [data, setData] = useState<{ kinds: Record<string, string>; rows: any[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    if (sp.get("new") === "1") setCreating(true);
  }, [sp]);
  const [version, setVersion] = useState<any>(null);
  const [kind, setKind] = useState<string | undefined>();
  const load = useCallback(() => {
    setBusy(true);
    partnerApi.get("/documents").then((r) => setData(r.data)).finally(() => setBusy(false));
  }, []);
  useEffect(load, [load]);
  const close = () => {
    setCreating(false);
    if (sp.get("new")) router.replace("/partner/documents");
  };
  const rows = (data?.rows || []).filter((d) => !kind || d.kind === kind);
  const bySupplier = new Map<string, any[]>();
  for (const d of rows) bySupplier.set(d.supplierName, [...(bySupplier.get(d.supplierName) || []), d]);
  return (
    <>
      <PageHeader
        icon={<FileProtectOutlined />} title={tr("เอกสาร / สัญญา")} subtitle={tr("สัญญารับยอด สัญญาตัวแทนจำหน่าย ใบอนุญาต ใบเสนอราคา — เก็บไว้ที่เดียว ร้านเห็นด้วย")}
        extra={<><Button icon={<ReloadOutlined />} loading={busy} onClick={load} /><Button type="primary" icon={<FileAddOutlined />} onClick={() => setCreating(true)}>{tr("แนบเอกสาร")}</Button></>}
      />
      <div style={{ marginBottom: 12 }}>
        <Select allowClear placeholder={tr("ทุกชนิด")} value={kind} onChange={setKind} style={{ minWidth: 220 }} options={Object.entries(data?.kinds || {}).map(([k, l]) => ({ value: k, label: tr(l) }))} />
      </div>
      {!data ? <Skeleton active /> : !rows.length ? (
        <Section><Empty description={tr("ยังไม่มีเอกสาร")}><Button type="primary" icon={<FileAddOutlined />} onClick={() => setCreating(true)}>{tr("แนบเอกสาร")}</Button></Empty></Section>
      ) : Array.from(bySupplier.entries()).map(([sup, docs]) => (
        <Section key={sup} title={sup} icon={<ShopOutlined />} extra={<Typography.Text type="secondary">{tr("{0} รายการ", docs.length)}</Typography.Text>}>
          {docs.map((d: any) => (
            <div key={d.id} style={{ display: "flex", gap: 14, padding: "12px 0", borderBottom: "1px solid #f0f3f2", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Typography.Text strong>{d.title}</Typography.Text>
                  <Pill tone="teal">{tr(d.kindLabel)}</Pill>
                  {d.source === "staff" && <Pill tone="blue">{tr("ร้านแนบ")}</Pill>}
                </div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {[d.docNo && `${tr("เลขที่")} ${d.docNo}`, (d.startDate || d.endDate) && `${tr("มีผล")} ${thDate(d.startDate) || "…"} – ${thDate(d.endDate) || "…"}`, `${tr("แนบเมื่อ")} ${dateTime(d.createdAt)}`].filter(Boolean).join(" · ")}
                </Typography.Text>
                {d.note && <div style={{ fontSize: 13, marginTop: 2 }}>{d.note}</div>}
                <div style={{ marginTop: 8 }}><FileStrip files={d.files} url={fileUrl} size={64} /></div>
              </div>
              <div><Button icon={<UploadOutlined />} onClick={() => setVersion(d)}>{tr("แนบฉบับใหม่")}</Button></div>
            </div>
          ))}
        </Section>
      ))}
      <NewDoc open={creating} kinds={data?.kinds || {}} onClose={close} onSaved={() => { close(); load(); }} />
      <AddVersion doc={version} onClose={() => setVersion(null)} onSaved={() => { setVersion(null); load(); }} />
    </>
  );
}

export default function Page() {
  return <PartnerShell><Suspense><Documents /></Suspense></PartnerShell>;
}
