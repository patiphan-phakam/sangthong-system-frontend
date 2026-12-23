"use client";
// รายละเอียดสินค้า (master-data): ข้อมูลทั่วไป · หน่วย & บาร์โค้ด · ราคา · ราคาพิเศษลูกค้า
import { tr } from "@/app/lib/pif/i18n";
import { ArrowLeftOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Col, Form, Input, message, Row, Select, Space, Spin, Switch, Table, Tabs, Tag, Typography } from "antd";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { fmtMoney, fmtQty, PRODUCT_STATUS, refLabel, saleModeOptions, useRefs } from "@/app/lib/pif/master";
import { confirmReset, SpecialPriceModal } from "@/app/lib/pif/special-price";
import { PageCard } from "@/app/lib/pif/page-card";
import { PricesTab } from "./prices-tab";
import { UnitsTab } from "./units-tab";
import { AuditHistory } from "@/app/lib/pif/audit-history";
import { DrugTab } from "./drug-tab";
import { CategoriesTab } from "./categories-tab";
import { ShelfPicker } from "./shelf-picker";

function GeneralTab({ product, refs, canEdit, onSaved }: { product: any; refs: any; canEdit: boolean; onSaved: (p: any) => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  useEffect(() => {
    form.setFieldsValue({
      nameTh: product.nameTh,
      nameEn: product.nameEn,
      legacyCode: product.legacyCode,
      coreProId: product.coreProId,
      description: product.description,
      productType: product.productType?.code,
      salesTaxCode: product.salesTaxCode?.code,
      brand: product.brand?.code,
      manufacturer: product.manufacturer?.code,
      trackLot: product.trackLot,
      trackExpiry: product.trackExpiry,
      saleMode: product.saleMode || "normal",
      status: product.status,
      aliases: (product.aliases || []).map((a: any) => a.alias),
    });
  }, [product, form]);

  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const { aliases, ...fields } = v;
    let r: any = await run(api.master.patch(`/products/${product.id}`, { ...fields, brand: fields.brand || null, manufacturer: fields.manufacturer || null, version: product.version }));
    if (!r) return;
    const before = (product.aliases || []).map((a: any) => a.alias).join("|");
    if ((aliases || []).join("|") !== before) r = (await run(api.master.put(`/products/${product.id}/aliases`, { aliases }))) || r;
    message.success(tr("บันทึกแล้ว"));
    onSaved(r);
  };

  return (
    <Form form={form} layout="vertical" disabled={!canEdit}>
      <Row gutter={12}>
        <Col span={12}><Form.Item name="nameTh" label={tr("ชื่อสินค้า (ไทย)")} rules={[{ required: true, message: tr("ใส่ชื่อสินค้า") }]}><Input maxLength={250} /></Form.Item></Col>
        <Col span={12}><Form.Item name="nameEn" label={tr("ชื่อสินค้า (อังกฤษ)")}><Input maxLength={250} /></Form.Item></Col>
        <Col span={6}><Form.Item name="legacyCode" label={tr("รหัส Membersoft")}><Input maxLength={30} /></Form.Item></Col>
        <Col span={6}><Form.Item name="coreProId" label={tr("รหัสสินค้าระบบหลังบ้าน (pro_id)")}><Input maxLength={30} /></Form.Item></Col>
        <Col span={6}><Form.Item name="productType" label={tr("ประเภทสินค้า")}><Select options={(refs["product-type"] || []).map((t: any) => ({ value: t.code, label: refLabel(t) }))} /></Form.Item></Col>
        <Col span={6}><Form.Item name="salesTaxCode" label={tr("ภาษีขาย")}><Select options={(refs["tax-code"] || []).map((t: any) => ({ value: t.code, label: t.name || t.code }))} /></Form.Item></Col>
        <Col span={6}><Form.Item name="brand" label={tr("ยี่ห้อ")}><Select allowClear showSearch optionFilterProp="label" options={(refs.brand || []).map((t: any) => ({ value: t.code, label: refLabel(t) }))} /></Form.Item></Col>
        <Col span={6}><Form.Item name="manufacturer" label={tr("ผู้ผลิต")}><Select allowClear showSearch optionFilterProp="label" options={(refs.manufacturer || []).map((t: any) => ({ value: t.code, label: refLabel(t) }))} /></Form.Item></Col>
        <Col span={4}><Form.Item name="trackLot" label={tr("ติดตามล็อต")} valuePropName="checked"><Switch /></Form.Item></Col>
        <Col span={4}><Form.Item name="trackExpiry" label={tr("ติดตามวันหมดอายุ")} valuePropName="checked"><Switch /></Form.Item></Col>
        <Col span={6}><Form.Item name="saleMode" label={tr("การขาย")} tooltip={tr("ของแถมเท่านั้น = เข้าบิลเป็นของแถมราคา 0 · ไม่ขาย = ของรางวัล")}><Select options={saleModeOptions()} /></Form.Item></Col>
        <Col span={4}><Form.Item name="status" label={tr("สถานะ")}><Select options={Object.entries(PRODUCT_STATUS).map(([k, s]) => ({ value: k, label: s.label }))} /></Form.Item></Col>
        <Col span={24}><Form.Item name="aliases" label={tr("ชื่อเรียกอื่น (ใช้ค้นหา)")}><Select mode="tags" tokenSeparators={[","]} open={false} /></Form.Item></Col>
        <Col span={24}><Form.Item name="description" label={tr("รายละเอียด")}><Input.TextArea rows={3} maxLength={5000} /></Form.Item></Col>
      </Row>
      {canEdit && <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>}
      <Typography.Paragraph type="secondary" style={{ marginTop: 12, fontSize: 12 }}>
        {tr("แก้ล่าสุด {0} โดย {1} · version {2}", dateTime(product.updatedAt), product.updatedBy || "-", product.version)}
      </Typography.Paragraph>
    </Form>
  );
}

function SpecialTab({ product, canEdit }: { product: any; canEdit: boolean }) {
  const api = usePif();
  const list = useLoad<any[]>(() => (api.ready ? api.master.get(`/products/${product.id}/special-prices`) : null), [api, product.id]);
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Space style={{ marginBottom: 12 }}>
        {canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>{tr("ตั้งราคาพิเศษ")}</Button>}
        {canEdit && !!list.data?.length && <Button danger onClick={() => confirmReset(api, { productId: product.id }, tr("Reset ราคาพิเศษสินค้านี้ของลูกค้าทุกคน"), list.reload)}>{tr("Reset ทุกลูกค้า")}</Button>}
      </Space>
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        loading={list.loading}
        dataSource={list.data || []}
        columns={[
          { title: tr("ลูกค้า"), render: (_, r: any) => <Link href={`/page/master/special-prices?customer=${r.customer?.id}`}>{r.customer?.code} · {r.customer?.displayName}</Link> },
          { title: tr("ราคา"), align: "right", render: (_, r: any) => <b>{fmtMoney(r.price)} / {r.priceUnit?.uom?.nameTh}</b> },
          { title: tr("เงื่อนไข"), render: (_, r: any) => (r.conditionUnit ? tr("ซื้อเป็น{0} ≥ {1}", r.conditionUnit.uom?.nameTh, fmtQty(r.minQty)) : Number(r.minQty) > 1 ? tr("≥ {0}", fmtQty(r.minQty)) : "-") },
          { title: tr("ตั้งโดย"), render: (_, r: any) => `${r.setBy} · ${dateTime(r.createdAt)}` },
          { title: tr("หมายเหตุ"), dataIndex: "note" },
          { title: "", render: (_, r: any) => canEdit && <Button size="small" danger onClick={() => confirmReset(api, { customerId: r.customer?.id, productId: product.id }, tr("Reset ราคาพิเศษของ {0}", r.customer?.displayName), list.reload)}>{tr("Reset")}</Button> },
        ]}
      />
      <SpecialPriceModal open={open} productId={product.id} onClose={() => setOpen(false)} onSaved={list.reload} />
    </div>
  );
}

export default function MasterProductPage() {
  const { id } = useParams() as { id: string };
  const api = usePif();
  const { can } = usePerms("master");
  const refs = useRefs(["uom", "product-type", "sales-channel", "tax-code", "price-level", "brand", "manufacturer"]);
  const { data: product, reload, loading } = useLoad<any>(() => (api.ready ? api.master.get(`/products/${id}`) : null), [api, id]);
  const [tab, setTab] = useState("units");

  if (!product) return <PageCard title={tr("สินค้า")}>{loading ? <Spin /> : tr("ไม่พบสินค้า")}</PageCard>;
  // ผลจาก PATCH/POST เป็นสินค้าเต็มแต่ไม่มี prices/suppliers → โหลดใหม่ทั้งก้อน
  const changed = () => reload();

  return (
    <div>
      <PageCard
        title={
          <Space>
            <Link href="/page/master/products"><ArrowLeftOutlined /></Link>
            <span>{product.code}</span>
            <span style={{ fontWeight: 400 }}>{product.nameTh}</span>
            <Tag color={PRODUCT_STATUS[product.status]?.color}>{PRODUCT_STATUS[product.status]?.label}</Tag>
          </Space>
        }
        extra={
          <Space>
            <ShelfPicker product={product} canEdit={can("shelf.manage")} onSaved={changed} />
            {product.legacyCode && <Tag color="gold">{tr("Membersoft: {0}", product.legacyCode)}</Tag>}
          </Space>
        }
      >
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: "units", label: tr("หน่วย & บาร์โค้ด"), children: <UnitsTab product={product} refs={refs} canEdit={can("product.manage")} canWeight={can("unit_weight.manage")} canBarcode={can("barcode.manage")} onChanged={changed} /> },
            { key: "prices", label: tr("ราคา"), children: <PricesTab product={product} refs={refs} canEdit={can("price.manage")} /> },
            { key: "special", label: tr("ราคาพิเศษลูกค้า"), children: <SpecialTab product={product} canEdit={can("customer_price.manage")} /> },
            { key: "general", label: tr("ข้อมูลทั่วไป"), children: <GeneralTab product={product} refs={refs} canEdit={can("product.manage")} onSaved={changed} /> },
            { key: "categories", label: tr("หมวด ({0})", (product.categories || []).length), children: <CategoriesTab product={product} canEdit={can("product.manage")} onSaved={changed} /> },
            { key: "drug", label: product.drug || (product.ingredients || []).length ? tr("ข้อมูลยา") : tr("ข้อมูลยา (ยังไม่มี)"), children: <DrugTab product={product} canEdit={can("product.manage")} onSaved={changed} /> },
            ...(can("audit.view") ? [{ key: "history", label: tr("ประวัติ"), children: <AuditHistory scope="PRODUCT" scopeRef={product.id} reloadKey={product} /> }] : []),
          ]}
        />
      </PageCard>
    </div>
  );
}
