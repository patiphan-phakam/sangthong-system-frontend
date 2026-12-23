"use client";
// สินค้า (master-data): ค้นด้วยชื่อ (สะกดผิดได้) / รหัสใหม่ / รหัส Membersoft / บาร์โค้ด · สร้างสินค้าพร้อมหน่วย
import { tr } from "@/app/lib/pif/i18n";
import { DeleteOutlined, PlusOutlined, ScanOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Col, Drawer, Form, Input, InputNumber, Row, Select, Space, Switch, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { fmtQty, PRODUCT_STATUS, refLabel, SALE_MODE, saleModeOptions, UnitTags, useRefs } from "@/app/lib/pif/master";

// ตัวคูณสู่หน่วยฐานจากแถวที่กรอก (คำนวณในหน้าจอให้เห็นก่อนบันทึก — ตัวจริงคิดที่ API)
function previewFactors(units: any[]): Record<number, number | string> {
  const out: Record<number, number | string> = {};
  const byUom = new Map(units.map((u, i) => [u?.uom, i]));
  const calc = (i: number, seen: Set<number>): number | string => {
    if (out[i] !== undefined) return out[i];
    const u = units[i];
    if (!u?.uom) return "?";
    if (!u.contains) return 1;
    if (seen.has(i)) return tr("วนกัน");
    const j = byUom.get(u.contains);
    if (j === undefined) return "?";
    const p = calc(j, new Set([...Array.from(seen), i]));
    return typeof p === "number" && Number(u.containsQty) > 0 ? p * Number(u.containsQty) : "?";
  };
  units.forEach((_, i) => (out[i] = calc(i, new Set())));
  return out;
}

export default function MasterProductsPage() {
  const api = usePif();
  const router = useRouter();
  const { can } = usePerms("master");
  const refs = useRefs(["uom", "product-type", "sales-channel", "tax-code"]);
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [saleMode, setSaleMode] = useState<string>();
  const [page, setPage] = useState(1);
  const list = useLoad<{ total: number; rows: any[]; exactMatch?: boolean }>(
    () => (api.ready ? api.master.get("/products", { params: { q: q || undefined, type, status, saleMode, take: 20, skip: (page - 1) * 20 } }) : null),
    [api, q, type, status, saleMode, page]
  );
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const units = Form.useWatch("units", form) || [];
  const factors = previewFactors(units);
  const uomOpts = (refs.uom || []).map((u) => ({ value: u.code, label: `${u.nameTh} (${u.code})` }));
  const channels = refs["sales-channel"] || [];

  const startCreate = () => {
    form.resetFields();
    form.setFieldsValue({
      productType: "GENERAL",
      salesTaxCode: "VAT7",
      trackLot: true,
      trackExpiry: true,
      saleMode: "normal",
      units: [{ uom: undefined, channels: channels.map((c) => c.code) }],
    });
    setOpen(true);
  };

  const create = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = {
      nameTh: v.nameTh,
      nameEn: v.nameEn || null,
      legacyCode: v.legacyCode || null,
      coreProId: v.coreProId || null,
      productType: v.productType,
      salesTaxCode: v.salesTaxCode,
      trackLot: v.trackLot,
      trackExpiry: v.trackExpiry,
      saleMode: v.saleMode,
      aliases: (v.aliases || []).filter(Boolean),
      units: (v.units || []).map((u: any) => ({
        uom: u.uom,
        contains: u.contains || null,
        containsQty: u.contains ? u.containsQty : null,
        grossWeightG: u.grossWeightG ?? undefined,
        volumeMl: u.volumeMl ?? undefined,
        barcodes: (u.barcodes || []).map((b: string) => b.trim()).filter(Boolean),
        channels: channels.map((c) => ({ channel: c.code, canSell: (u.channels || []).includes(c.code), visible: (u.channels || []).includes(c.code) })),
      })),
    };
    const r = await run(api.master.post("/products", body), tr("สร้างสินค้าแล้ว"));
    if (r) {
      setOpen(false);
      router.push(`/page/master/products/${(r as any).id}`);
    }
  };

  return (
    <div>
      <PageCard title={tr("สินค้า หน่วย ราคา")} extra={can("product.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={startCreate}>{tr("เพิ่มสินค้า")}</Button>}>
        <Space wrap>
          <Input.Search
            allowClear
            prefix={<ScanOutlined />}
            placeholder={tr("ยิงบาร์โค้ด / พิมพ์ชื่อ (สะกดผิดได้) / รหัสใหม่ / รหัส Membersoft")}
            style={{ width: 460 }}
            onSearch={(v) => {
              setPage(1);
              setQ(v.trim());
            }}
          />
          <Select allowClear placeholder={tr("ประเภทสินค้า")} style={{ width: 180 }} value={type} onChange={(v) => { setPage(1); setType(v); }} options={(refs["product-type"] || []).map((t) => ({ value: t.code, label: refLabel(t) }))} />
          <Select allowClear placeholder={tr("สถานะ (ไม่รวมเลิกขาย)")} style={{ width: 200 }} value={status} onChange={(v) => { setPage(1); setStatus(v); }} options={Object.entries(PRODUCT_STATUS).map(([k, s]) => ({ value: k, label: s.label }))} />
          <Select allowClear placeholder={tr("การขาย")} style={{ width: 170 }} value={saleMode} onChange={(v) => { setPage(1); setSaleMode(v); }} options={saleModeOptions()} />
        </Space>
        {q && list.data?.exactMatch === false && list.data.total > 0 && <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>{tr("ไม่พบรหัส/บาร์โค้ดตรงตัว — แสดงชื่อที่ใกล้เคียง")}</Typography.Paragraph>}
      </PageCard>
      <PageCard title={tr("สินค้า {0} รายการ", list.data?.total ?? 0)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          size="middle"
          loading={list.loading}
          dataSource={list.data?.rows || []}
          pagination={{ current: page, pageSize: 20, total: list.data?.total || 0, onChange: setPage, showSizeChanger: false }}
          onRow={(r: any) => ({ onDoubleClick: () => router.push(`/page/master/products/${r.id}`) })}
          columns={[
            { title: tr("รหัส"), dataIndex: "code", width: 110, render: (v, r: any) => <Link href={`/page/master/products/${r.id}`}>{v}</Link> },
            { title: tr("รหัส Membersoft"), dataIndex: "legacyCode", width: 140, render: (v) => v || "-" },
            { title: tr("ชื่อสินค้า"), render: (_, r: any) => <><div>{r.nameTh}</div>{r.nameEn && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.nameEn}</Typography.Text>}</> },
            { title: tr("ประเภท"), width: 120, render: (_, r: any) => refLabel(r.productType) },
            { title: tr("หน่วย"), render: (_, r: any) => <UnitTags units={r.units || []} /> },
            { title: tr("บาร์โค้ด"), width: 90, align: "right", render: (_, r: any) => (r.units || []).reduce((s: number, u: any) => s + (u.barcodes?.length || 0), 0) },
            { title: tr("การขาย"), dataIndex: "saleMode", width: 130, render: (v) => (v && v !== "normal" ? <Tag color={SALE_MODE[v]?.color}>{SALE_MODE[v]?.label || v}</Tag> : <Typography.Text type="secondary">{SALE_MODE.normal.label}</Typography.Text>) },
            { title: tr("สถานะ"), dataIndex: "status", width: 100, render: (v) => <Tag color={PRODUCT_STATUS[v]?.color}>{PRODUCT_STATUS[v]?.label || v}</Tag> },
          ]}
        />
      </PageCard>

      <Drawer
        title={tr("เพิ่มสินค้า")}
        width={980}
        open={open}
        onClose={() => setOpen(false)}
        keyboard={false}
        maskClosable={false}
        destroyOnClose
        extra={<Space><Button onClick={() => setOpen(false)}>{tr("ยกเลิก")}</Button><Button type="primary" onClick={create}>{tr("บันทึก")}</Button></Space>}
      >
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="nameTh" label={tr("ชื่อสินค้า (ไทย)")} rules={[{ required: true, message: tr("ใส่ชื่อสินค้า") }]}><Input maxLength={250} /></Form.Item></Col>
            <Col span={12}><Form.Item name="nameEn" label={tr("ชื่อสินค้า (อังกฤษ)")}><Input maxLength={250} /></Form.Item></Col>
            <Col span={6}><Form.Item name="legacyCode" label={tr("รหัส Membersoft")} extra={tr("รหัสเดิมที่พนักงานจำได้")}><Input maxLength={30} /></Form.Item></Col>
            <Col span={6}><Form.Item name="coreProId" label={tr("รหัสสินค้าระบบหลังบ้าน (pro_id)")} extra={tr("ใช้อ่านต้นทุน/สต๊อก")}><Input maxLength={30} /></Form.Item></Col>
            <Col span={6}><Form.Item name="productType" label={tr("ประเภทสินค้า")}><Select options={(refs["product-type"] || []).map((t) => ({ value: t.code, label: refLabel(t) }))} /></Form.Item></Col>
            <Col span={6}><Form.Item name="salesTaxCode" label={tr("ภาษีขาย")}><Select options={(refs["tax-code"] || []).map((t: any) => ({ value: t.code, label: t.name || t.code }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="aliases" label={tr("ชื่อเรียกอื่น (ใช้ค้นหา)")}><Select mode="tags" tokenSeparators={[","]} placeholder={tr("พิมพ์แล้วกด Enter")} /></Form.Item></Col>
            <Col span={6}><Form.Item name="trackLot" label={tr("ติดตามล็อต")} valuePropName="checked"><Switch /></Form.Item></Col>
            <Col span={6}><Form.Item name="trackExpiry" label={tr("ติดตามวันหมดอายุ")} valuePropName="checked"><Switch /></Form.Item></Col>
            <Col span={6}><Form.Item name="saleMode" label={tr("การขาย")} tooltip={tr("ของแถมเท่านั้น = เข้าบิลเป็นของแถมราคา 0 · ไม่ขาย = ของรางวัล")}><Select options={saleModeOptions()} /></Form.Item></Col>
          </Row>

          <Typography.Title level={5}>{tr("หน่วย")}</Typography.Title>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 12 }}
            message={tr("หน่วยเล็กสุด (เช่น ขวด) ไม่ต้องเลือก \"บรรจุ\" = หน่วยฐาน · หน่วยใหญ่ใส่ว่าบรรจุหน่วยไหนกี่ชิ้น เช่น แพ็ค = 6 ขวด, ลัง = 24 โหล · หน่วยที่ไม่ใส่บาร์โค้ด ระบบออกบาร์โค้ดภายในให้อัตโนมัติ")}
          />
          <Form.List name="units">
            {(fields, { add, remove }) => (
              <>
                {fields.map((f, i) => {
                  const others = units.filter((u: any, j: number) => j !== i && u?.uom).map((u: any) => ({ value: u.uom, label: uomOpts.find((o) => o.value === u.uom)?.label || u.uom }));
                  const fac = factors[i];
                  const base = units.find((u: any) => u?.uom && !u.contains);
                  return (
                    <div key={f.key} style={{ border: "1px solid #f0f0f0", borderRadius: 8, padding: "12px 12px 0", marginBottom: 10 }}>
                      <Row gutter={8} align="top">
                        <Col span={5}><Form.Item name={[f.name, "uom"]} label={tr("หน่วย")} rules={[{ required: true, message: tr("เลือกหน่วย") }]}><Select showSearch optionFilterProp="label" options={uomOpts} /></Form.Item></Col>
                        <Col span={5}><Form.Item name={[f.name, "contains"]} label={tr("บรรจุหน่วย")}><Select allowClear options={others} placeholder={tr("(หน่วยฐาน)")} /></Form.Item></Col>
                        <Col span={4}>
                          <Form.Item name={[f.name, "containsQty"]} label={tr("จำนวน")} rules={[{ validator: (_, v) => (!units[i]?.contains || Number(v) > 0 ? Promise.resolve() : Promise.reject(tr("ใส่จำนวน"))) }]}>
                            <InputNumber min={0} style={{ width: "100%" }} disabled={!units[i]?.contains} />
                          </Form.Item>
                        </Col>
                        <Col span={4}><Form.Item name={[f.name, "grossWeightG"]} label={tr("น้ำหนักรวม (กรัม)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                        <Col span={4}><Form.Item name={[f.name, "volumeMl"]} label={tr("ปริมาตร (มล.)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                        <Col span={2} style={{ paddingTop: 30, textAlign: "right" }}>{fields.length > 1 && <Button danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} />}</Col>
                        <Col span={10}><Form.Item name={[f.name, "barcodes"]} label={tr("บาร์โค้ดจากสินค้า (ยิงได้หลายอัน)")}><Select mode="tags" tokenSeparators={[",", " "]} open={false} placeholder={tr("ยิง/พิมพ์แล้ว Enter — ว่าง = ระบบออกให้")} /></Form.Item></Col>
                        <Col span={10}><Form.Item name={[f.name, "channels"]} label={tr("ขายในช่องทาง")}><Checkbox.Group options={channels.map((c) => ({ value: c.code, label: c.name || c.code }))} /></Form.Item></Col>
                        <Col span={4} style={{ paddingTop: 30 }}>
                          {typeof fac === "number" ? (
                            <Tag color={fac === 1 ? "blue" : "geekblue"}>{fac === 1 ? tr("หน่วยฐาน") : `= ${fmtQty(fac)} ${uomOpts.find((o) => o.value === base?.uom)?.label?.split(" (")[0] || ""}`}</Tag>
                          ) : (
                            <Tag color="red">{fac}</Tag>
                          )}
                        </Col>
                      </Row>
                    </div>
                  );
                })}
                <Button icon={<PlusOutlined />} onClick={() => add({ channels: channels.map((c) => c.code) })} disabled={fields.length >= 20}>{tr("เพิ่มหน่วย")}</Button>
              </>
            )}
          </Form.List>
        </Form>
      </Drawer>
    </div>
  );
}
