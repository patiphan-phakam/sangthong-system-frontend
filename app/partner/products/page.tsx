"use client";
// ผู้แทนเสนอสินค้าใหม่ (R19-P1): กรอกชื่อ หน่วย บาร์โค้ด ราคาทุน/ราคาขายแนะนำ ข้อมูลยา ดีลเปิดตัว ส่วนลดเพิ่ม รูป → ร้านตรวจ (ส่งกลับแก้ / ไม่รับ / รับ = สร้างสินค้าในระบบร้าน)
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { dateTime } from "@/app/lib/pif/labels";
import { partnerApi } from "@/app/lib/pif/rep-api";
import {
  CheckCircleOutlined, DeleteOutlined, EditOutlined, ExperimentOutlined, InboxOutlined, MedicineBoxOutlined, PlusOutlined, ReloadOutlined, RollbackOutlined, TagsOutlined,
} from "@ant-design/icons";
import { Alert, Button, Col, Collapse, Drawer, Empty, Form, Grid, Image, Input, InputNumber, Modal, Row, Segmented, Select, Skeleton, Typography, Upload, message } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { PartnerShell, useRepMe } from "../shell";
import { BRAND, PageHeader, Pill, Section, StatTile } from "../ui";
import { DRUG_CLASS, FileStrip, PP_STATUS, money, unitChain } from "@/app/lib/pif/rep-products";

const fileUrl = (id: string) => `/svc/partner/rep/files/${id}`;

function ProposalForm({ open, edit, onClose, onSaved }: { open: boolean; edit: any | null; onClose: () => void; onSaved: () => void }) {
  const { me } = useRepMe();
  const screens = Grid.useBreakpoint();
  const [form] = Form.useForm();
  const [files, setFiles] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const units = Form.useWatch("units", form) || [];
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (edit) {
      form.setFieldsValue({ repId: edit.repId, ...edit.data, drug: edit.data.drug || {}, deals: edit.data.deals || [] });
      setFiles(edit.files.map((f: any) => ({ ...f, keep: true })));
    } else {
      form.setFieldsValue({ repId: me?.reps[0]?.repId, units: [{ name: "" }], deals: [] });
      setFiles([]);
    }
  }, [open, edit, form, me]);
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
  const submit = async (v: any) => {
    setBusy(true);
    const data = { ...v, repId: undefined };
    const keep = files.filter((f) => f.keep).map((f) => f.id), fresh = files.filter((f) => !f.keep).map((f) => f.id);
    try {
      if (edit) await partnerApi.post(`/product-proposals/${edit.id}`, { version: edit.version, data, keepFileIds: keep, fileIds: fresh });
      else await partnerApi.post("/product-proposals", { repId: v.repId, data, fileIds: fresh });
      message.success(edit ? tr("ส่งข้อเสนอที่แก้แล้ว") : tr("ส่งข้อเสนอให้ร้านแล้ว — ร้านจะได้รับแจ้งเตือน"));
      onSaved();
    } catch (e: any) {
      message.error(trMsg(e?.response?.data?.message) || tr("ส่งไม่สำเร็จ"));
    }
    setBusy(false);
  };
  const sectionTitle = (icon: React.ReactNode, t: string) => <Typography.Text strong style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 15, margin: "8px 0 12px", color: BRAND.primary }}>{icon}{t}</Typography.Text>;
  return (
    <Drawer
      open={open} onClose={onClose} width={screens.md ? 760 : "100%"} destroyOnClose
      title={edit ? tr("แก้ข้อเสนอ #{0}", edit.no) : tr("เสนอสินค้าใหม่")}
      extra={<Button type="primary" loading={busy} onClick={() => form.submit()}>{edit ? tr("ส่งใหม่") : tr("ส่งให้ร้าน")}</Button>}
    >
      {edit?.staffNote && edit.status === "needs_change" && <Alert type="warning" showIcon message={tr("ร้านขอให้แก้")} description={edit.staffNote} style={{ marginBottom: 16 }} />}
      <Form form={form} layout="vertical" onFinish={submit} scrollToFirstError>
        <Form.Item name="repId" label={tr("เสนอในนาม")} rules={[{ required: true }]}>
          <Select disabled={!!edit} options={me?.reps.map((r) => ({ value: r.repId, label: `${r.supplierName} · ${r.departmentName}` }))} />
        </Form.Item>
        {sectionTitle(<ExperimentOutlined />, tr("ข้อมูลสินค้า"))}
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="nameTh" label={tr("ชื่อสินค้า (ไทย)")} rules={[{ required: true, message: tr("ใส่ชื่อสินค้า") }]}><Input maxLength={250} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="nameEn" label={tr("ชื่อภาษาอังกฤษ")}><Input maxLength={250} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="genericName" label={tr("ชื่อสามัญ / ตัวยา")}><Input maxLength={250} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="tradeName" label={tr("ชื่อการค้า")}><Input maxLength={250} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="category" label={tr("หมวด / ประเภท")}><Input maxLength={120} placeholder={tr("เช่น ยาแก้ปวด, วิตามิน")} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="manufacturer" label={tr("ผู้ผลิต")}><Input maxLength={200} /></Form.Item></Col>
          <Col span={24}><Form.Item name="description" label={tr("รายละเอียด / จุดเด่น")}><Input.TextArea rows={3} maxLength={3000} showCount /></Form.Item></Col>
        </Row>

        {sectionTitle(<InboxOutlined />, tr("หน่วยและราคา (เรียงจากหน่วยเล็กไปใหญ่)"))}
        <Form.List name="units">
          {(fields, { add, remove }) => (
            <>
              {fields.map((f, i) => (
                <div key={f.key} style={{ border: "1px solid #e6ecea", borderRadius: 12, padding: "12px 12px 0", marginBottom: 10, background: i === 0 ? "#fafcfb" : "#fff" }}>
                  <Row gutter={10} align="bottom">
                    <Col xs={12} md={5}><Form.Item name={[f.name, "name"]} label={i === 0 ? tr("หน่วยเล็กสุด") : tr("หน่วยที่ {0}", i + 1)} rules={[{ required: true, message: tr("ใส่ชื่อหน่วย") }]}><Input maxLength={40} placeholder={i === 0 ? tr("เม็ด") : tr("แผง")} /></Form.Item></Col>
                    {i > 0 ? (
                      <Col xs={12} md={5}><Form.Item name={[f.name, "qty"]} label={tr("= กี่ {0}", units[i - 1]?.name || tr("หน่วยก่อนหน้า"))} rules={[{ required: true, message: tr("ใส่จำนวน") }]}><InputNumber min={2} precision={0} style={{ width: "100%" }} /></Form.Item></Col>
                    ) : <Col xs={12} md={5} />}
                    <Col xs={24} md={6}><Form.Item name={[f.name, "barcode"]} label={tr("บาร์โค้ด")}><Input maxLength={40} inputMode="numeric" /></Form.Item></Col>
                    <Col xs={10} md={4}><Form.Item name={[f.name, "cost"]} label={tr("ราคาทุน")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                    <Col xs={10} md={3}><Form.Item name={[f.name, "price"]} label={tr("ขายแนะนำ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                    <Col xs={4} md={1}><Form.Item label=" ">{i > 0 && <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} />}</Form.Item></Col>
                  </Row>
                </div>
              ))}
              {fields.length < 6 && <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ name: "" })}>{tr("เพิ่มหน่วยที่ใหญ่ขึ้น")}</Button>}
              {units.length > 1 && <Typography.Text type="secondary" style={{ display: "block", marginTop: 6, fontSize: 12 }}>{unitChain(units.map((u: any) => ({ ...u, name: u?.name || "?" })))}</Typography.Text>}
            </>
          )}
        </Form.List>

        <Collapse ghost style={{ margin: "12px -16px 0" }} defaultActiveKey={edit?.data?.drug ? ["drug"] : []} items={[{
          key: "drug", label: <Typography.Text strong style={{ color: BRAND.primary }}><MedicineBoxOutlined /> {tr("ข้อมูลยา (ถ้าเป็นยา)")}</Typography.Text>,
          children: (
            <Row gutter={12}>
              <Col xs={24} md={12}><Form.Item name={["drug", "drugClass"]} label={tr("ประเภทยา")}><Select allowClear options={DRUG_CLASS.map((d) => ({ ...d, label: tr(d.label) }))} /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name={["drug", "registrationNo"]} label={tr("เลขทะเบียนยา")}><Input maxLength={40} /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name={["drug", "strength"]} label={tr("ความแรง")}><Input maxLength={120} placeholder="500 mg" /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name={["drug", "dosageForm"]} label={tr("รูปแบบยา")}><Input maxLength={80} placeholder={tr("เม็ด / แคปซูล / น้ำ")} /></Form.Item></Col>
              <Col span={24}><Form.Item name={["drug", "indication"]} label={tr("ข้อบ่งใช้")}><Input.TextArea rows={2} maxLength={1000} /></Form.Item></Col>
              <Col span={24}><Form.Item name={["drug", "storage"]} label={tr("การเก็บรักษา")}><Input maxLength={300} /></Form.Item></Col>
            </Row>
          ),
        }]} />

        {sectionTitle(<TagsOutlined />, tr("ดีลเปิดตัว / ส่วนลด"))}
        <Form.List name="deals">
          {(fields, { add, remove }) => (
            <>
              {fields.map((f) => (
                <div key={f.key} style={{ border: "1px solid #e6ecea", borderRadius: 12, padding: "12px 12px 0", marginBottom: 10, position: "relative" }}>
                  <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} style={{ position: "absolute", right: 4, top: 4 }} />
                  <Form.Item name={[f.name, "title"]} label={tr("หัวข้อ")} rules={[{ required: true, message: tr("ใส่หัวข้อ") }]}><Input maxLength={120} placeholder={tr("เช่น โปรเปิดตัว, ราคาพิเศษ 3 เดือนแรก")} style={{ maxWidth: "calc(100% - 36px)" }} /></Form.Item>
                  <Form.Item name={[f.name, "detail"]} label={tr("รายละเอียด")} rules={[{ required: true, message: tr("ใส่รายละเอียด") }]}><Input.TextArea rows={2} maxLength={1500} placeholder={tr("เช่น ซื้อ 10 กล่อง แถม 1 กล่อง")} /></Form.Item>
                </div>
              ))}
              {fields.length < 10 && <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({})} style={{ marginBottom: 12 }}>{tr("เพิ่มหัวข้อดีล")}</Button>}
            </>
          )}
        </Form.List>
        <Form.Item name="extraDiscount" label={tr("ส่วนลดเพิ่ม")}><Input.TextArea rows={2} maxLength={1000} placeholder={tr("เช่น ลดเพิ่ม 2% เมื่อจ่ายภายใน 30 วัน")} /></Form.Item>

        <Typography.Text strong style={{ display: "block", margin: "8px 0", color: BRAND.primary }}>{tr("รูปสินค้า / เอกสารประกอบ (สูงสุด 12 ไฟล์)")}</Typography.Text>
        <Upload.Dragger accept="image/jpeg,image/png,image/webp,application/pdf" multiple showUploadList={false} beforeUpload={upload} disabled={files.length >= 12}>
          <p style={{ fontSize: 28, color: BRAND.primary, margin: 0 }}><InboxOutlined /></p>
          <p style={{ margin: 0 }}>{tr("แตะเพื่อถ่ายรูป/เลือกไฟล์ หรือลากมาวาง")}</p>
          <p style={{ margin: 0, fontSize: 12, color: BRAND.muted }}>{tr("รูป JPG/PNG/WEBP หรือ PDF ไม่เกิน 10 MB")}</p>
        </Upload.Dragger>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {files.map((f) => (
            <div key={f.id} style={{ position: "relative" }}>
              <FileStrip files={[f]} url={fileUrl} />
              <Button size="small" shape="circle" danger icon={<DeleteOutlined />} onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))} style={{ position: "absolute", top: -6, right: -6 }} />
            </div>
          ))}
        </div>
        <Form.Item name="note" label={tr("หมายเหตุถึงร้าน")} style={{ marginTop: 16 }}><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
      </Form>
    </Drawer>
  );
}

function ProposalCard({ p, onEdit, onReload }: { p: any; onEdit: (p: any) => void; onReload: () => void }) {
  const [label, tone] = PP_STATUS[p.status] || [p.status, "gray"];
  const img = p.files.find((f: any) => f.contentType.startsWith("image/"));
  const d = p.data;
  const act = async (path: string, ok: string) => {
    try {
      await partnerApi.post(`/product-proposals/${p.id}/${path}`);
      message.success(ok);
      onReload();
    } catch (e: any) {
      message.error(trMsg(e?.response?.data?.message) || tr("ไม่สำเร็จ"));
    }
  };
  return (
    <div style={{ display: "flex", gap: 14, padding: 14, borderRadius: 14, background: "#fff", border: p.notice ? `1px solid ${BRAND.accent}` : "1px solid #e8eeec", marginBottom: 10, flexWrap: "wrap" }}>
      <div style={{ width: 84, height: 84, flex: "none", borderRadius: 12, background: "#f0f5f4", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {img ? <Image src={fileUrl(img.id)} width={84} height={84} style={{ objectFit: "cover" }} alt="" /> : <ExperimentOutlined style={{ fontSize: 30, color: "#9fb9b3" }} />}
      </div>
      <div style={{ flex: 1, minWidth: 200 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Typography.Text strong style={{ fontSize: 15 }}>{p.nameTh}</Typography.Text>
          <Pill tone={tone}>{tr(label)}</Pill>
          {p.masterProductCode && <Pill tone="teal">{tr("รหัสสินค้า")} {p.masterProductCode}</Pill>}
        </div>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>#{p.no} · {p.supplierName} · {tr("ส่งเมื่อ")} {dateTime(p.createdAt)}</Typography.Text>
        <div style={{ fontSize: 13, marginTop: 4 }}>
          {d.genericName && <span>{d.genericName} · </span>}
          {unitChain(d.units)}
          {d.units.some((u: any) => u.price) && <span style={{ color: BRAND.muted }}> · {tr("ขายแนะนำ")} {d.units.filter((u: any) => u.price).map((u: any) => `${money(u.price)}/${u.name}`).join(", ")}</span>}
        </div>
        {d.deals?.length > 0 && <div style={{ marginTop: 4 }}>{d.deals.map((x: any, i: number) => <Pill key={i} tone="purple">{x.title}</Pill>)}</div>}
        {p.staffNote && ["needs_change", "rejected", "approved"].includes(p.status) && <Alert style={{ marginTop: 8 }} type={p.status === "approved" ? "success" : p.status === "rejected" ? "error" : "warning"} showIcon message={`${tr("ร้าน")}: ${p.staffNote}`} />}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, justifyContent: "center" }}>
        {["submitted", "needs_change"].includes(p.status) && <Button type={p.status === "needs_change" ? "primary" : "default"} icon={<EditOutlined />} onClick={() => onEdit(p)}>{p.status === "needs_change" ? tr("แก้แล้วส่งใหม่") : tr("แก้ไข")}</Button>}
        {["submitted", "needs_change"].includes(p.status) && <Button danger type="text" icon={<RollbackOutlined />} onClick={() => Modal.confirm({ title: tr("ถอนข้อเสนอนี้?"), okText: tr("ถอน"), okButtonProps: { danger: true }, cancelText: tr("กลับ"), onOk: () => act("withdraw", tr("ถอนแล้ว")) })}>{tr("ถอน")}</Button>}
        {p.notice && <Button icon={<CheckCircleOutlined />} onClick={() => act("ack", tr("รับทราบแล้ว"))}>{tr("รับทราบ")}</Button>}
      </div>
    </div>
  );
}

function Products() {
  const router = useRouter();
  const sp = useSearchParams();
  const [rows, setRows] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState<{ open: boolean; edit: any | null }>({ open: false, edit: null });
  useEffect(() => {
    if (sp.get("new") === "1") setForm({ open: true, edit: null });
  }, [sp]);
  const load = useCallback(() => {
    setBusy(true);
    partnerApi.get("/product-proposals").then((r) => setRows(r.data)).finally(() => setBusy(false));
  }, []);
  useEffect(load, [load]);
  const count = (s: string) => (rows || []).filter((p) => p.status === s).length;
  const shown = useMemo(() => (rows || []).filter((p) => filter === "all" || p.status === filter), [rows, filter]);
  const close = () => {
    setForm({ open: false, edit: null });
    if (sp.get("new")) router.replace("/partner/products");
  };
  return (
    <>
      <PageHeader icon={<ExperimentOutlined />} title={tr("เสนอสินค้าใหม่")} subtitle={tr("เสนอสินค้า ราคาแนะนำ ดีลเปิดตัว — ร้านตรวจแล้วเพิ่มเข้าระบบให้เอง")} extra={<><Button icon={<ReloadOutlined />} loading={busy} onClick={load} /><Button type="primary" icon={<PlusOutlined />} onClick={() => setForm({ open: true, edit: null })}>{tr("เสนอสินค้าใหม่")}</Button></>} />
      <Row gutter={[10, 10]} style={{ marginBottom: 16 }}>
        <Col xs={12} md={6}><StatTile label={tr("รอร้านตรวจ")} value={count("submitted")} icon={<InboxOutlined />} tone="blue" /></Col>
        <Col xs={12} md={6}><StatTile label={tr("ร้านขอให้แก้")} value={count("needs_change")} icon={<EditOutlined />} tone="orange" alert={!!count("needs_change")} /></Col>
        <Col xs={12} md={6}><StatTile label={tr("ร้านรับแล้ว")} value={count("approved")} icon={<CheckCircleOutlined />} tone="teal" /></Col>
        <Col xs={12} md={6}><StatTile label={tr("ร้านไม่รับ")} value={count("rejected")} icon={<RollbackOutlined />} tone="red" /></Col>
      </Row>
      <Section bodyPad={12}>
        <div style={{ overflowX: "auto", marginBottom: 12 }}>
          <Segmented value={filter} onChange={(v) => setFilter(String(v))} options={[{ value: "all", label: tr("ทั้งหมด") }, ...Object.entries(PP_STATUS).map(([k, [l]]) => ({ value: k, label: tr(l) }))]} />
        </div>
        {!rows ? <Skeleton active /> : !shown.length ? (
          <Empty description={tr("ยังไม่มีข้อเสนอ")}><Button type="primary" icon={<PlusOutlined />} onClick={() => setForm({ open: true, edit: null })}>{tr("เสนอสินค้าใหม่")}</Button></Empty>
        ) : shown.map((p) => <ProposalCard key={p.id} p={p} onEdit={(x) => setForm({ open: true, edit: x })} onReload={load} />)}
      </Section>
      <ProposalForm open={form.open} edit={form.edit} onClose={close} onSaved={() => { close(); load(); }} />
    </>
  );
}

export default function Page() {
  return <PartnerShell><Suspense><Products /></Suspense></PartnerShell>;
}
