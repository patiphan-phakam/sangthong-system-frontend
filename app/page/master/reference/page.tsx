"use client";
// ข้อมูลอ้างอิง (master-data /ref/:kind) + หมวดสินค้าแบบ tree
// ฟอร์มสร้างจากชนิดช่องที่ API บอก (GET /ref) — เพิ่มชนิดใหม่ที่ backend แล้วหน้านี้ใช้ได้เลย · ไม่มีลบ ใช้ปิด (active=false)
import { tr } from "@/app/lib/pif/i18n";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Col, Form, Input, InputNumber, Menu, Modal, Row, Select, Space, Switch, Table, Tabs, Tag, Typography } from "antd";
import { useMemo, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PRODUCT_STATUS } from "@/app/lib/pif/master";
import { PageCard } from "@/app/lib/pif/page-card";

const KIND_LABEL: Record<string, string> = {
  uom: tr("หน่วยนับ"),
  "sales-channel": tr("ช่องทางขาย"),
  "tax-code": tr("รหัสภาษี"),
  "price-level": tr("ระดับราคา"),
  "product-type": tr("ประเภทสินค้า"),
  brand: tr("ยี่ห้อ"),
  manufacturer: tr("ผู้ผลิต"),
  "category-type": tr("ประเภทหมวด"),
  "customer-type": tr("ประเภทลูกค้า"),
  "customer-group": tr("กลุ่มลูกค้า"),
  "dosage-form": tr("รูปแบบยา"),
  route: tr("วิธีบริหารยา"),
  "drug-class": tr("กลุ่มยา"),
  "legal-class": tr("ประเภทยาตามกฎหมาย"),
  "active-ingredient": tr("ตัวยาสำคัญ"),
};
const FIELD_LABEL: Record<string, string> = {
  code: tr("รหัส"),
  nameTh: tr("ชื่อไทย"),
  nameEn: tr("ชื่ออังกฤษ"),
  name: tr("ชื่อ"),
  kind: tr("ชนิด"),
  active: tr("ใช้งาน"),
  sort: tr("ลำดับ"),
  priceIncludesVat: tr("ราคารวม VAT"),
  isDrug: tr("เป็นยา"),
  country: tr("ประเทศ"),
  allowMultiple: tr("ใส่ได้หลายหมวด"),
  requiresVerification: tr("ต้องมีคนยืนยัน"),
  defaultPriceLevel: tr("ระดับราคาเริ่มต้น"),
  genericName: tr("ชื่อสามัญ"),
  atcCode: tr("รหัส ATC"),
};
const ENUM_LABEL: Record<string, string> = { count: tr("นับชิ้น"), weight: tr("น้ำหนัก"), volume: tr("ปริมาตร"), length: tr("ความยาว") };
const HINT: Record<string, string> = {
  uom: tr("หน่วยที่ใช้ได้กับทุกสินค้า (ขวด แพ็ค ลัง …) — ตัวคูณกำหนดรายสินค้าที่หน้าสินค้า"),
  "price-level": tr("ระดับราคา P1–P6 (เพิ่มได้) — ลูกค้าแต่ละรายมีระดับปกติของตัวเอง"),
  "category-type": tr("ประเภทหมวด เช่น หมวดร้าน / อาการ / กลุ่มยา — ตัวหมวดจริงจัดการที่แท็บ \"หมวดสินค้า\""),
};

function RefTable({ kind, fields, readOnly, canEdit, priceLevels }: { kind: string; fields: Record<string, string>; readOnly: boolean; canEdit: boolean; priceLevels: any[] }) {
  const api = usePif();
  const list = useLoad<any[]>(() => (api.ready ? api.master.get(`/ref/${kind}`, { params: { all: "true" } }) : null), [api, kind]);
  const [editing, setEditing] = useState<any | "new" | null>(null);
  const [form] = Form.useForm();
  const editable = canEdit && !readOnly;
  const entries = Object.entries(fields);

  const open = (row: any | "new") => {
    setEditing(row);
    form.resetFields();
    form.setFieldsValue(row === "new" ? { active: true, sort: 0, ...(fields.priceIncludesVat ? { priceIncludesVat: true } : {}) } : row);
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body: any = {};
    for (const [f, t] of entries) {
      if (v[f] === undefined) continue;
      if (editing !== "new" && t === "code") continue; // รหัสถูกอ้างจากที่อื่น ไม่แก้
      body[f] = t === "optstr" && v[f] === "" ? null : t === "uuid?" ? v[f] ?? null : v[f];
    }
    const r = editing === "new" ? await run(api.master.post(`/ref/${kind}`, body), tr("เพิ่มแล้ว")) : await run(api.master.patch(`/ref/${kind}/${editing.id}`, body), tr("บันทึกแล้ว"));
    if (r) {
      setEditing(null);
      list.reload();
    }
  };

  const render = (f: string, t: string, v: any) => {
    if (t === "bool") return v ? <Tag color={f === "active" ? "green" : "blue"}>{f === "active" ? tr("ใช้งาน") : tr("ใช่")}</Tag> : f === "active" ? <Tag>{tr("ปิด")}</Tag> : "-";
    if (t.startsWith("enum:")) return ENUM_LABEL[v] || v;
    if (t === "uuid?") return priceLevels.find((l) => l.id === v)?.code || "-";
    return v ?? "-";
  };

  const input = (f: string, t: string) => {
    if (t === "bool") return <Switch />;
    if (t === "int") return <InputNumber precision={0} style={{ width: "100%" }} />;
    if (t.startsWith("enum:")) return <Select options={t.slice(5).split(",").map((x) => ({ value: x, label: ENUM_LABEL[x] || x }))} />;
    if (t === "uuid?") return <Select allowClear options={priceLevels.map((l) => ({ value: l.id, label: `${l.code} · ${l.name}` }))} />;
    return <Input maxLength={t === "code" ? 30 : 250} disabled={t === "code" && editing !== "new"} style={t === "code" ? { textTransform: "uppercase" } : undefined} />;
  };

  return (
    <div>
      {HINT[kind] && <Typography.Paragraph type="secondary">{HINT[kind]}</Typography.Paragraph>}
      {editable && <Button type="primary" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => open("new")}>{tr("เพิ่ม{0}", KIND_LABEL[kind] || kind)}</Button>}
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        loading={list.loading}
        dataSource={list.data || []}
        pagination={{ pageSize: 20 }}
        columns={[
          ...(kind === "tax-code"
            ? [
                { title: tr("รหัส"), dataIndex: "code" },
                { title: tr("ชื่อ"), dataIndex: "name" },
                { title: tr("อัตรา"), render: (_: any, r: any) => (r.rates || []).map((x: any) => <Tag key={x.id}>{Number(x.rate)}% {tr("ตั้งแต่")} {String(x.effectiveFrom).slice(0, 10)}</Tag>) },
              ]
            : entries.map(([f, t]) => ({ title: FIELD_LABEL[f] || f, dataIndex: f, render: (v: any) => render(f, t, v) }))),
          { title: "", width: 50, render: (_: any, r: any) => editable && <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} /> },
        ]}
      />
      <Modal title={editing === "new" ? tr("เพิ่ม{0}", KIND_LABEL[kind] || kind) : tr("แก้{0}", KIND_LABEL[kind] || kind)} open={!!editing} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setEditing(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={8}>
            {entries.map(([f, t]) => (
              <Col span={t === "bool" ? 8 : 12} key={f}>
                <Form.Item name={f} label={FIELD_LABEL[f] || f} valuePropName={t === "bool" ? "checked" : "value"} rules={t === "code" || t === "str" ? [{ required: true, message: tr("ต้องกรอก") }] : undefined}>
                  {input(f, t)}
                </Form.Item>
              </Col>
            ))}
          </Row>
          {editing !== "new" && fields.active && <Typography.Text type="secondary">{tr("ไม่มีการลบ — ปิด \"ใช้งาน\" แทน (เอกสารเก่ายังอ้างได้)")}</Typography.Text>}
        </Form>
      </Modal>
    </div>
  );
}

function CategoriesTab({ canEdit }: { canEdit: boolean }) {
  const api = usePif();
  const types = useLoad<any[]>(() => (api.ready ? api.master.get("/ref/category-type") : null), [api]);
  const [type, setType] = useState<string>();
  const cur = type || types.data?.[0]?.code;
  const list = useLoad<any[]>(() => (api.ready && cur ? api.master.get("/categories", { params: { type: cur } }) : null), [api, cur]);
  const [editing, setEditing] = useState<{ row?: any; parent?: any } | null>(null);
  const [form] = Form.useForm();

  // แปลงรายการแบน (เรียงตาม path) → tree ของ antd Table
  const tree = useMemo(() => {
    const byId: Record<string, any> = {};
    const roots: any[] = [];
    for (const c of list.data || []) byId[c.id] = { ...c, key: c.id };
    for (const c of list.data || []) {
      const node = byId[c.id];
      const parent = c.parentId && byId[c.parentId];
      if (parent) (parent.children ||= []).push(node);
      else roots.push(node);
    }
    const sort = (arr: any[]): void => arr.sort((a, b) => a.sort - b.sort || a.nameTh.localeCompare(b.nameTh)).forEach((n) => n.children && sort(n.children));
    sort(roots);
    return roots;
  }, [list.data]);

  const open = (row?: any, parent?: any) => {
    setEditing({ row, parent });
    form.resetFields();
    form.setFieldsValue(row ? { code: row.code, nameTh: row.nameTh, nameEn: row.nameEn, sort: row.sort, status: row.status } : { sort: 0 });
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const r = editing?.row
      ? await run(api.master.patch(`/categories/${editing.row.id}`, { nameTh: v.nameTh, nameEn: v.nameEn || null, sort: v.sort || 0, status: v.status }), tr("บันทึกแล้ว"))
      : await run(api.master.post("/categories", { type: cur, parentId: editing?.parent?.id || null, code: v.code, nameTh: v.nameTh, nameEn: v.nameEn || null, sort: v.sort || 0 }), tr("เพิ่มหมวดแล้ว"));
    if (r) {
      setEditing(null);
      list.reload();
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 12 }} wrap>
        <Select style={{ width: 240 }} value={cur} onChange={setType} options={(types.data || []).map((t) => ({ value: t.code, label: t.nameTh || t.code }))} />
        {canEdit && cur && <Button type="primary" icon={<PlusOutlined />} onClick={() => open()}>{tr("เพิ่มหมวดระดับบนสุด")}</Button>}
        <Typography.Text type="secondary">{tr("ย้ายหมวดไปอยู่ใต้หมวดอื่นยังไม่รองรับ")}</Typography.Text>
      </Space>
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        loading={list.loading}
        dataSource={tree}
        pagination={false}
        expandable={{ defaultExpandAllRows: true }}
        columns={[
          { title: tr("ชื่อหมวด"), render: (_, c: any) => <>{c.nameTh}{c.nameEn && <Typography.Text type="secondary" style={{ marginLeft: 6, fontSize: 12 }}>{c.nameEn}</Typography.Text>}</> },
          { title: tr("รหัส"), dataIndex: "code" },
          { title: tr("ลำดับ"), dataIndex: "sort", align: "right" },
          { title: tr("สินค้า"), align: "right", render: (_, c: any) => c._count?.products ?? 0 },
          { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={PRODUCT_STATUS[v]?.color}>{PRODUCT_STATUS[v]?.label || v}</Tag> },
          {
            title: "",
            width: 170,
            render: (_, c: any) =>
              canEdit && (
                <Space>
                  <Button size="small" icon={<PlusOutlined />} onClick={() => open(undefined, c)}>{tr("หมวดย่อย")}</Button>
                  <Button size="small" icon={<EditOutlined />} onClick={() => open(c)} />
                </Space>
              ),
          },
        ]}
      />
      <Modal
        title={editing?.row ? tr("แก้หมวด {0}", editing.row.nameTh) : editing?.parent ? tr("เพิ่มหมวดย่อยใต้ {0}", editing.parent.nameTh) : tr("เพิ่มหมวด")}
        open={!!editing}
        okText={tr("บันทึก")}
        cancelText={tr("ยกเลิก")}
        onOk={save}
        onCancel={() => setEditing(null)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Row gutter={8}>
            <Col span={8}><Form.Item name="code" label={tr("รหัส")} rules={[{ required: true, message: tr("ต้องกรอก") }]}><Input maxLength={40} disabled={!!editing?.row} style={{ textTransform: "uppercase" }} /></Form.Item></Col>
            <Col span={16}><Form.Item name="nameTh" label={tr("ชื่อไทย")} rules={[{ required: true, message: tr("ต้องกรอก") }]}><Input maxLength={150} /></Form.Item></Col>
            <Col span={16}><Form.Item name="nameEn" label={tr("ชื่ออังกฤษ")}><Input maxLength={150} /></Form.Item></Col>
            <Col span={8}><Form.Item name="sort" label={tr("ลำดับ")}><InputNumber precision={0} style={{ width: "100%" }} /></Form.Item></Col>
            {editing?.row && <Col span={12}><Form.Item name="status" label={tr("สถานะ")}><Select options={Object.entries(PRODUCT_STATUS).map(([k, s]) => ({ value: k, label: s.label }))} /></Form.Item></Col>}
          </Row>
        </Form>
      </Modal>
    </div>
  );
}

export default function MasterReferencePage() {
  const api = usePif();
  const { can } = usePerms("master");
  const kinds = useLoad<{ name: string; fields: Record<string, string>; readOnly: boolean }[]>(() => (api.ready ? api.master.get("/ref") : null), [api]);
  const priceLevels = useLoad<any[]>(() => (api.ready ? api.master.get("/ref/price-level", { params: { all: "true" } }) : null), [api]);
  const [kind, setKind] = useState("uom");
  const k = (kinds.data || []).find((x) => x.name === kind);
  const canEdit = can("reference.manage");

  return (
    <PageCard title={tr("ข้อมูลอ้างอิง / หมวด")}>
      <Tabs
        items={[
          {
            key: "ref",
            label: tr("ข้อมูลอ้างอิง"),
            children: (
              <Row gutter={16}>
                <Col flex="220px">
                  <Menu mode="inline" selectedKeys={[kind]} onClick={(e) => setKind(e.key)} items={(kinds.data || []).map((x) => ({ key: x.name, label: KIND_LABEL[x.name] || x.name }))} />
                </Col>
                <Col flex="auto">
                  {k && <RefTable key={k.name} kind={k.name} fields={k.fields} readOnly={k.readOnly} canEdit={canEdit} priceLevels={priceLevels.data || []} />}
                </Col>
              </Row>
            ),
          },
          { key: "categories", label: tr("หมวดสินค้า"), children: <CategoriesTab canEdit={canEdit} /> },
        ]}
      />
    </PageCard>
  );
}
