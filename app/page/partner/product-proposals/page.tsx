"use client";
// สินค้าใหม่ที่ผู้แทนเสนอ (R19-P1) — คิวตรวจของร้าน: ส่งกลับแก้ / ไม่รับ / รับ = สร้างสินค้าในข้อมูลหลัก (สิทธิ์เพิ่มสินค้าของผู้ใช้เอง) แล้วผูกรหัสกับข้อเสนอ
import { run, useLoad, usePerms, usePif } from "@/app/lib/pif/api";
import { tr } from "@/app/lib/pif/i18n";
import { dateTime } from "@/app/lib/pif/labels";
import { MasterProductPicker, useRefs } from "@/app/lib/pif/master";
import { PageCard } from "@/app/lib/pif/page-card";
import { DRUG_CLASS, PP_STATUS, money, unitChain } from "@/app/lib/pif/rep-products";
import { AuthFile } from "@/app/lib/pif/partner-files";
import { CheckOutlined, CloseOutlined, LinkOutlined, PlusCircleOutlined, RollbackOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Descriptions, Drawer, Empty, Form, Image, Input, InputNumber, Modal, Segmented, Select, Space, Table, Tag, Timeline, Typography, message } from "antd";
import { useEffect, useState } from "react";

const TONE_COLOR: Record<string, string> = { blue: "blue", orange: "orange", teal: "green", red: "red", gray: "default" };
const statusTag = (s: string) => <Tag color={TONE_COLOR[PP_STATUS[s]?.[1] || "gray"]}>{tr(PP_STATUS[s]?.[0] || s)}</Tag>;

function CreateProduct({ p, onClose, onDone }: { p: any; onClose: () => void; onDone: () => void }) {
  const api = usePif();
  const refs = useRefs(["uom", "price-level"]);
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const d = p.data;
  const guess = (name: string) => refs.uom?.find((u) => u.nameTh === name || u.code === name.toUpperCase())?.code;
  useEffect(() => {
    form.setFieldsValue({
      nameTh: d.nameTh, nameEn: d.nameEn, genericName: d.genericName, tradeName: d.tradeName, description: d.description,
      units: d.units.map((u: any) => ({ uom: guess(u.name), qty: u.qty, barcode: u.barcode, price: u.price })),
      setPrice: d.units.some((u: any) => u.price), level: refs["price-level"]?.[0]?.code, note: "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refs.uom, refs["price-level"]]);
  const submit = async (v: any) => {
    setBusy(true);
    const units = v.units.map((u: any, i: number) => ({ uom: u.uom, ...(i > 0 ? { contains: v.units[i - 1].uom, containsQty: u.qty } : {}), barcodes: u.barcode ? [u.barcode] : [] }));
    const prod = await run(api.master.post("/products", { nameTh: v.nameTh, nameEn: v.nameEn, genericName: v.genericName, tradeName: v.tradeName, description: v.description, units }));
    if (!prod) return setBusy(false);
    let note = v.note || "";
    if (v.setPrice) {
      const rows = (prod as any).units.map((pu: any, i: number) => ({ productUnitId: pu.id, level: v.level, price: v.units[i]?.price })).filter((r: any) => r.price !== null && r.price !== undefined && r.price !== "");
      if (rows.length && !(await run(api.master.post("/prices", { rows: rows.map((r: any) => ({ ...r, reason: tr("ราคาแนะนำจากผู้แทน #{0}", p.no) })) })))) message.warning(tr("สร้างสินค้าแล้ว แต่ตั้งราคาไม่สำเร็จ — ตั้งราคาที่หน้าสินค้าภายหลัง"));
    }
    const ok = await run(api.partner.post(`/product-proposals/${p.id}/approve`, { productId: (prod as any).id, note: note || undefined }), tr("สร้างสินค้า {0} และรับข้อเสนอแล้ว", (prod as any).code));
    setBusy(false);
    if (ok) onDone();
  };
  return (
    <Modal open title={tr("สร้างสินค้าจากข้อเสนอ #{0}", p.no)} onCancel={onClose} onOk={() => form.submit()} okText={tr("สร้างสินค้าและรับข้อเสนอ")} confirmLoading={busy} width={820}>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("ตรวจ/แก้ก่อนสร้าง — สร้างในข้อมูลหลักด้วยสิทธิ์ของคุณ (ต้องมีสิทธิ์เพิ่มสินค้า) · หมวด/ข้อมูลยา/รูป เพิ่มต่อที่หน้าสินค้า")} />
      <Form form={form} layout="vertical" onFinish={submit}>
        <Space wrap style={{ width: "100%" }} styles={{ item: { flex: "1 1 240px" } }}>
          <Form.Item name="nameTh" label={tr("ชื่อสินค้า (ไทย)")} rules={[{ required: true }]}><Input maxLength={250} /></Form.Item>
          <Form.Item name="nameEn" label={tr("ชื่อภาษาอังกฤษ")}><Input maxLength={250} /></Form.Item>
          <Form.Item name="genericName" label={tr("ชื่อสามัญ")}><Input maxLength={250} /></Form.Item>
          <Form.Item name="tradeName" label={tr("ชื่อการค้า")}><Input maxLength={250} /></Form.Item>
        </Space>
        <Form.Item name="description" label={tr("รายละเอียด")}><Input.TextArea rows={2} maxLength={5000} /></Form.Item>
        <Typography.Text strong>{tr("หน่วย (เล็ก → ใหญ่)")}</Typography.Text>
        <Form.List name="units">
          {(fields) => (
            <Table scroll={{ x: "max-content" }}
              size="small" pagination={false} rowKey="key" dataSource={fields} style={{ margin: "8px 0 12px" }}
              columns={[
                { title: tr("ผู้แทนเขียน"), render: (_: any, f: any) => d.units[f.name]?.name },
                { title: tr("หน่วยในระบบ"), render: (_: any, f: any) => <Form.Item name={[f.name, "uom"]} rules={[{ required: true, message: tr("เลือกหน่วย") }]} style={{ margin: 0 }}><Select showSearch optionFilterProp="label" style={{ width: 150 }} options={(refs.uom || []).map((u) => ({ value: u.code, label: `${u.nameTh || u.code} (${u.code})` }))} /></Form.Item> },
                { title: tr("= กี่หน่วยก่อนหน้า"), render: (_: any, f: any) => f.name > 0 && <Form.Item name={[f.name, "qty"]} rules={[{ required: true }]} style={{ margin: 0 }}><InputNumber min={2} precision={0} style={{ width: 90 }} /></Form.Item> },
                { title: tr("บาร์โค้ด"), render: (_: any, f: any) => <Form.Item name={[f.name, "barcode"]} style={{ margin: 0 }}><Input style={{ width: 150 }} /></Form.Item> },
                { title: tr("ราคาทุน (ผู้แทน)"), render: (_: any, f: any) => money(d.units[f.name]?.cost) },
                { title: tr("ราคาขาย"), render: (_: any, f: any) => <Form.Item name={[f.name, "price"]} style={{ margin: 0 }}><InputNumber min={0} style={{ width: 100 }} /></Form.Item> },
              ]}
            />
          )}
        </Form.List>
        <Space wrap>
          <Form.Item name="setPrice" valuePropName="checked" style={{ margin: 0 }}><Checkbox>{tr("ตั้งราคาขายตามช่อง \"ราคาขาย\" (ต้องมีสิทธิ์ตั้งราคา)")}</Checkbox></Form.Item>
          <Form.Item name="level" style={{ margin: 0 }}><Select style={{ width: 200 }} options={(refs["price-level"] || []).map((l) => ({ value: l.code, label: `${l.code} · ${l.name}` }))} /></Form.Item>
        </Space>
        <Form.Item name="note" label={tr("ข้อความถึงผู้แทน")} style={{ marginTop: 12 }}><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
      </Form>
    </Modal>
  );
}

function Detail({ id, onClose, onChanged, can }: { id: string; onClose: () => void; onChanged: () => void; can: boolean }) {
  const api = usePif();
  const det = useLoad<any>(() => (api.ready ? api.partner.get(`/product-proposals/${id}`) : null), [api, id]);
  const [decide, setDecide] = useState<"return" | "reject" | "link" | null>(null);
  const [creating, setCreating] = useState(false);
  const [form] = Form.useForm();
  const p = det.data;
  const done = () => { setDecide(null); setCreating(false); det.reload(); onChanged(); };
  const submitDecision = async (v: any) => {
    const ok = decide === "link"
      ? await run(api.partner.post(`/product-proposals/${id}/approve`, { productId: v.productId, note: v.note }), tr("รับข้อเสนอแล้ว"))
      : await run(api.partner.post(`/product-proposals/${id}/${decide}`, { version: p.version, note: v.note }), decide === "return" ? tr("ส่งกลับให้ผู้แทนแก้แล้ว") : tr("บันทึกไม่รับแล้ว"));
    if (ok) done();
  };
  const d = p?.data;
  return (
    <Drawer open width={760} onClose={onClose} title={p ? <Space>#{p.no} {p.nameTh} {statusTag(p.status)}</Space> : tr("กำลังโหลด")}
      extra={p?.status === "submitted" && can && (
        <Space wrap>
          <Button icon={<RollbackOutlined />} onClick={() => { form.resetFields(); setDecide("return"); }}>{tr("ส่งกลับแก้")}</Button>
          <Button danger icon={<CloseOutlined />} onClick={() => { form.resetFields(); setDecide("reject"); }}>{tr("ไม่รับ")}</Button>
          <Button icon={<LinkOutlined />} onClick={() => { form.resetFields(); setDecide("link"); }}>{tr("ผูกสินค้าที่มีอยู่")}</Button>
          <Button type="primary" icon={<PlusCircleOutlined />} onClick={() => setCreating(true)}>{tr("สร้างสินค้าและรับ")}</Button>
        </Space>
      )}
    >
      {!p ? null : (
        <>
          {p.staffNote && <Alert type={p.status === "rejected" ? "error" : p.status === "approved" ? "success" : "warning"} showIcon message={p.staffNote} style={{ marginBottom: 12 }} />}
          {p.masterProductCode && <Alert type="success" showIcon message={tr("สร้างเป็นสินค้า {0} แล้ว", p.masterProductCode)} style={{ marginBottom: 12 }} />}
          <Descriptions size="small" column={{ xs: 1, md: 2 }} bordered>
            <Descriptions.Item label={tr("บริษัท")}>{p.supplierName} · {p.departmentName}</Descriptions.Item>
            <Descriptions.Item label={tr("ผู้แทน")}>{p.repName}</Descriptions.Item>
            <Descriptions.Item label={tr("ชื่ออังกฤษ")}>{d.nameEn || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("ชื่อสามัญ")}>{d.genericName || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("ชื่อการค้า")}>{d.tradeName || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("หมวด")}>{d.category || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("ผู้ผลิต")}>{d.manufacturer || "-"}</Descriptions.Item>
            <Descriptions.Item label={tr("หน่วย")}>{unitChain(d.units)}</Descriptions.Item>
            {d.description && <Descriptions.Item label={tr("รายละเอียด")} span={2}><span style={{ whiteSpace: "pre-wrap" }}>{d.description}</span></Descriptions.Item>}
          </Descriptions>
          <Table scroll={{ x: "max-content" }} size="small" pagination={false} rowKey="name" style={{ marginTop: 12 }} dataSource={d.units}
            columns={[{ title: tr("หน่วย"), dataIndex: "name" }, { title: tr("ตัวคูณ"), render: (_: any, u: any, i: number) => (i ? `= ${u.qty} ${d.units[i - 1].name}` : tr("หน่วยเล็กสุด")) }, { title: tr("บาร์โค้ด"), dataIndex: "barcode" }, { title: tr("ราคาทุน"), render: (_: any, u: any) => money(u.cost) }, { title: tr("ขายแนะนำ"), render: (_: any, u: any) => money(u.price) }]} />
          {d.drug && (
            <Descriptions size="small" title={tr("ข้อมูลยา")} column={{ xs: 1, md: 2 }} bordered style={{ marginTop: 16 }}>
              <Descriptions.Item label={tr("ประเภทยา")}>{tr(DRUG_CLASS.find((x) => x.value === d.drug.drugClass)?.label || "-")}</Descriptions.Item>
              <Descriptions.Item label={tr("เลขทะเบียนยา")}>{d.drug.registrationNo || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("ความแรง")}>{d.drug.strength || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("รูปแบบยา")}>{d.drug.dosageForm || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("ข้อบ่งใช้")} span={2}>{d.drug.indication || "-"}</Descriptions.Item>
              <Descriptions.Item label={tr("การเก็บรักษา")} span={2}>{d.drug.storage || "-"}</Descriptions.Item>
            </Descriptions>
          )}
          {(d.deals?.length > 0 || d.extraDiscount) && (
            <div style={{ marginTop: 16 }}>
              <Typography.Text strong>{tr("ดีลเปิดตัว / ส่วนลด")}</Typography.Text>
              {d.deals.map((x: any, i: number) => <div key={i} style={{ padding: "6px 10px", background: "#f9f0ff", borderRadius: 8, marginTop: 6 }}><b>{x.title}</b><div style={{ whiteSpace: "pre-wrap" }}>{x.detail}</div></div>)}
              {d.extraDiscount && <div style={{ padding: "6px 10px", background: "#fff7e6", borderRadius: 8, marginTop: 6 }}><b>{tr("ส่วนลดเพิ่ม")}</b>: {d.extraDiscount}</div>}
            </div>
          )}
          {d.note && <Alert style={{ marginTop: 12 }} message={`${tr("หมายเหตุจากผู้แทน")}: ${d.note}`} />}
          <Typography.Text strong style={{ display: "block", margin: "16px 0 8px" }}>{tr("รูป / ไฟล์")}</Typography.Text>
          {p.files.length ? <Image.PreviewGroup><Space wrap>{p.files.map((f: any) => <AuthFile key={f.id} f={f} />)}</Space></Image.PreviewGroup> : <Typography.Text type="secondary">{tr("ไม่มี")}</Typography.Text>}
          <Typography.Text strong style={{ display: "block", margin: "16px 0 8px" }}>{tr("ประวัติ")}</Typography.Text>
          <Timeline items={p.history.map((h: any) => ({ children: <><div>{h.action}</div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateTime(h.at)} · {h.actor}{h.detail?.note ? ` · ${h.detail.note}` : ""}</Typography.Text></> }))} />
        </>
      )}
      <Modal open={!!decide} title={decide === "return" ? tr("ส่งกลับให้ผู้แทนแก้") : decide === "reject" ? tr("ไม่รับข้อเสนอนี้") : tr("ผูกกับสินค้าที่มีอยู่แล้ว")} onCancel={() => setDecide(null)} onOk={() => form.submit()} okButtonProps={{ danger: decide === "reject" }} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={submitDecision}>
          {decide === "link" && <Form.Item name="productId" label={tr("สินค้าในข้อมูลหลัก")} rules={[{ required: true, message: tr("เลือกสินค้า") }]}><MasterProductPicker style={{ width: "100%" }} /></Form.Item>}
          <Form.Item name="note" label={decide === "link" ? tr("ข้อความถึงผู้แทน") : tr("เหตุผล / สิ่งที่ต้องแก้ (ผู้แทนเห็น)")} rules={decide === "link" ? [] : [{ required: true, message: tr("ใส่เหตุผล") }]}><Input.TextArea rows={3} maxLength={1000} /></Form.Item>
        </Form>
      </Modal>
      {creating && p && <CreateProduct p={p} onClose={() => setCreating(false)} onDone={done} />}
    </Drawer>
  );
}

export default function Page() {
  const api = usePif();
  const { can, loaded } = usePerms("partner");
  const [status, setStatus] = useState("submitted");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const list = useLoad<{ rows: any[]; counts: Record<string, number> }>(() => (api.ready ? api.partner.get("/product-proposals", { params: { status, q: q || undefined } }) : null), [api, status, q]);
  const c = list.data?.counts || {};
  return (
    <PageCard title={tr("สินค้าใหม่จากผู้แทน")} extra={<Input.Search allowClear placeholder={tr("ค้นชื่อสินค้า / บริษัท")} onSearch={setQ} style={{ width: 260 }} />}>
      {loaded && !can("partner.product.review") && <Alert type="warning" showIcon message={tr("ไม่มีสิทธิ์ตรวจสินค้าใหม่จากผู้แทน")} style={{ marginBottom: 12 }} />}
      <Segmented
        style={{ marginBottom: 12 }} value={status} onChange={(v) => setStatus(String(v))}
        options={[["submitted", tr("รอตรวจ")], ["needs_change", tr("รอผู้แทนแก้")], ["approved", tr("รับแล้ว")], ["rejected", tr("ไม่รับ")], ["withdrawn", tr("ผู้แทนถอน")], ["all", tr("ทั้งหมด")]].map(([k, l]) => ({ value: k, label: `${tr(l)}${k !== "all" && c[k] ? ` (${c[k]})` : ""}` }))}
      />
      <Table scroll={{ x: "max-content" }}
        size="small" rowKey="id" loading={list.loading} dataSource={list.data?.rows || []} locale={{ emptyText: <Empty description={tr("ไม่มีรายการ")} /> }}
        onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: "pointer" } })}
        columns={[
          { title: "#", dataIndex: "no", width: 60 },
          { title: tr("สินค้า"), render: (_: any, r: any) => <><b>{r.nameTh}</b><div style={{ fontSize: 12, color: "#888" }}>{r.data.genericName || ""} {unitChain(r.data.units)}</div></> },
          { title: tr("บริษัท"), render: (_: any, r: any) => <>{r.supplierName}<div style={{ fontSize: 12, color: "#888" }}>{r.repName}</div></> },
          { title: tr("ขายแนะนำ"), render: (_: any, r: any) => r.data.units.filter((u: any) => u.price).map((u: any) => `${money(u.price)}/${u.name}`).join(", ") || "-" },
          { title: tr("สถานะ"), render: (_: any, r: any) => <>{statusTag(r.status)}{r.masterProductCode && <Tag icon={<CheckOutlined />} color="green">{r.masterProductCode}</Tag>}</> },
          { title: tr("อัปเดต"), render: (_: any, r: any) => dateTime(r.updatedAt) },
        ]}
      />
      {open && <Detail id={open} onClose={() => setOpen(null)} onChanged={list.reload} can={can("partner.product.review")} />}
    </PageCard>
  );
}
