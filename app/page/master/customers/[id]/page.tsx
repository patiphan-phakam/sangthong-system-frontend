"use client";
// รายละเอียดลูกค้า: ข้อมูลทั่วไป · ที่อยู่ & ผู้ติดต่อ · เครดิต & กลุ่ม (โครงไว้ ใส่ข้อมูลจริงทีหลัง) · ทางไปราคาพิเศษ
import { tr } from "@/app/lib/pif/i18n";
import { ArrowLeftOutlined, TagsOutlined } from "@ant-design/icons";
import { Alert, Button, Col, Form, Input, InputNumber, Row, Select, Space, Spin, Switch, Tabs, Tag, Typography } from "antd";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { PRODUCT_STATUS, useRefs } from "@/app/lib/pif/master";
import { AuditHistory } from "@/app/lib/pif/audit-history";
import { PageCard } from "@/app/lib/pif/page-card";
import { AddressesContacts, PartyFormFields } from "@/app/lib/pif/party";

const PAYMENT_TERM: Record<string, string> = { cash: tr("เงินสด"), credit: tr("เครดิต"), prepaid: tr("จ่ายก่อน") };

function GeneralTab({ c, refs, canEdit, onSaved }: { c: any; refs: any; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  useEffect(() => {
    form.setFieldsValue({
      kind: c.party?.kind,
      legalName: c.party?.legalName,
      taxId: c.party?.taxId,
      branchNo: c.party?.branchNo,
      displayName: c.displayName,
      customerType: c.customerType?.code,
      priceLevel: c.priceLevel?.code,
      defaultChannel: c.defaultChannel?.code,
      legacyCode: c.legacyCode,
      salesRepUser: c.salesRepUser,
      note: c.note,
      status: c.status,
    });
  }, [c, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { ...v, version: c.version, taxId: v.taxId || null, branchNo: v.branchNo || null, legacyCode: v.legacyCode || null, salesRepUser: v.salesRepUser || null, note: v.note || null, defaultChannel: v.defaultChannel || null, displayName: v.displayName || v.legalName };
    if (await run(api.master.patch(`/customers/${c.id}`, body), tr("บันทึกแล้ว"))) onSaved();
  };
  return (
    <Form form={form} layout="vertical" disabled={!canEdit}>
      <PartyFormFields />
      <Row gutter={12}>
        <Col span={6}><Form.Item name="customerType" label={tr("ประเภทลูกค้า")}><Select options={(refs["customer-type"] || []).map((t: any) => ({ value: t.code, label: t.name || t.code }))} /></Form.Item></Col>
        <Col span={6}>
          <Form.Item name="priceLevel" label={tr("ระดับราคาปกติ")} extra={tr("ราคาที่ลูกค้าได้เมื่อไม่มีราคาพิเศษ / หลัง reset")}>
            <Select options={(refs["price-level"] || []).map((l: any) => ({ value: l.code, label: `${l.code} · ${l.name}` }))} />
          </Form.Item>
        </Col>
        <Col span={6}><Form.Item name="defaultChannel" label={tr("ช่องทางหลัก")}><Select allowClear options={(refs["sales-channel"] || []).map((x: any) => ({ value: x.code, label: x.name || x.code }))} /></Form.Item></Col>
        <Col span={6}><Form.Item name="status" label={tr("สถานะ")}><Select options={Object.entries(PRODUCT_STATUS).map(([k, s]) => ({ value: k, label: k === "discontinued" ? tr("เลิกติดต่อ") : s.label }))} /></Form.Item></Col>
        <Col span={6}><Form.Item name="legacyCode" label={tr("รหัส Membersoft")}><Input maxLength={30} /></Form.Item></Col>
        <Col span={6}><Form.Item name="salesRepUser" label={tr("พนักงานขาย (username)")}><Input maxLength={100} /></Form.Item></Col>
        <Col span={12}><Form.Item name="note" label={tr("หมายเหตุ")}><Input maxLength={2000} /></Form.Item></Col>
      </Row>
      {canEdit && <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>}
      <Typography.Paragraph type="secondary" style={{ marginTop: 12, fontSize: 12 }}>{tr("แก้ล่าสุด {0} · version {1}", dateTime(c.updatedAt), c.version)}</Typography.Paragraph>
    </Form>
  );
}

function CreditTab({ c, refs, canCredit, canEdit, onSaved }: { c: any; refs: any; canCredit: boolean; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  const [groups, setGroups] = useState<string[]>([]);
  const term = Form.useWatch("paymentTerm", form);
  const onHold = Form.useWatch("onHold", form);
  useEffect(() => {
    const cr = c.credit || {};
    form.setFieldsValue({ paymentTerm: cr.paymentTerm || "cash", creditLimit: cr.creditLimit === null || cr.creditLimit === undefined ? null : Number(cr.creditLimit), creditDays: cr.creditDays ?? null, deliveryVat: cr.deliveryVat !== false, onHold: !!cr.onHold, holdReason: cr.holdReason });
    setGroups((c.groups || []).map((g: any) => g.group?.code));
  }, [c, form]);
  const saveCredit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    // รอบวางบิลตั้งที่หน้าลูกหนี้ — ส่งค่าเดิมกลับ ไม่ให้ถูกล้างเป็นรายใบ
    if (await run(api.master.put(`/customers/${c.id}/credit`, { ...v, billingCycle: c.credit?.billingCycle, billingDay: c.credit?.billingDay ?? null, holdReason: v.holdReason || null }), tr("บันทึกเครดิตแล้ว"))) onSaved();
  };
  const saveGroups = async () => (await run(api.master.put(`/customers/${c.id}/groups`, { groups }), tr("บันทึกกลุ่มแล้ว"))) && onSaved();
  return (
    <Row gutter={24}>
      <Col span={14}>
        <Typography.Title level={5}>{tr("เครดิต")}</Typography.Title>
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={tr("โครงไว้ก่อน — ยอดหนี้คงค้างมาจากระบบลูกหนี้ ไม่เก็บที่นี่")} />
        <Form form={form} layout="vertical" disabled={!canCredit}>
          <Row gutter={8}>
            <Col span={8}><Form.Item name="paymentTerm" label={tr("เงื่อนไขชำระ")}><Select options={Object.entries(PAYMENT_TERM).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="creditLimit" label={tr("วงเงิน (บาท)")}><InputNumber min={0} style={{ width: "100%" }} disabled={term !== "credit"} /></Form.Item></Col>
            <Col span={8}><Form.Item name="creditDays" label={tr("เครดิต (วัน)")}><InputNumber min={0} max={365} precision={0} style={{ width: "100%" }} disabled={term !== "credit"} /></Form.Item></Col>
            <Col span={8}><Form.Item name="deliveryVat" label={tr("ใบส่งสินค้าขายส่ง")} valuePropName="checked" tooltip={tr("ค่าเริ่มตอนออกใบส่งสินค้าที่หน้าขาย — แก้ต่อบิลได้")}><Switch checkedChildren={tr("มี VAT")} unCheckedChildren={tr("ไม่มี VAT")} disabled={term !== "credit"} /></Form.Item></Col>
            <Col span={8}><Form.Item name="onHold" label={tr("ระงับการขาย")} valuePropName="checked"><Switch /></Form.Item></Col>
            <Col span={8}><Form.Item name="holdReason" label={tr("เหตุผลที่ระงับ")}><Input maxLength={200} disabled={!onHold} /></Form.Item></Col>
          </Row>
          {canCredit && <Button type="primary" onClick={saveCredit}>{tr("บันทึกเครดิต")}</Button>}
          {c.credit?.updatedBy && <Typography.Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>{tr("แก้ล่าสุด {0} โดย {1}", dateTime(c.credit.updatedAt), c.credit.updatedBy)}</Typography.Paragraph>}
        </Form>
      </Col>
      <Col span={10}>
        <Typography.Title level={5}>{tr("กลุ่มลูกค้า")}</Typography.Title>
        <Select mode="multiple" style={{ width: "100%" }} disabled={!canEdit} value={groups} onChange={setGroups} placeholder={tr("เลือกกลุ่ม (อยู่ได้หลายกลุ่ม)")} options={(refs["customer-group"] || []).map((g: any) => ({ value: g.code, label: g.name || g.code }))} />
        {canEdit && <Button style={{ marginTop: 8 }} onClick={saveGroups}>{tr("บันทึกกลุ่ม")}</Button>}
        {!(refs["customer-group"] || []).length && <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>{tr("ยังไม่มีกลุ่ม — เพิ่มที่เมนู ข้อมูลอ้างอิง → กลุ่มลูกค้า")}</Typography.Paragraph>}
      </Col>
    </Row>
  );
}

export default function MasterCustomerPage() {
  const { id } = useParams() as { id: string };
  const api = usePif();
  const { can } = usePerms("master");
  const refs = useRefs(["customer-type", "price-level", "sales-channel", "customer-group"]);
  const { data: c, reload, loading } = useLoad<any>(() => (api.ready ? api.master.get(`/customers/${id}`) : null), [api, id]);
  const [tab, setTab] = useState("general");
  if (!c) return <PageCard title={tr("ลูกค้า")}>{loading ? <Spin /> : tr("ไม่พบลูกค้า")}</PageCard>;
  const canEdit = can("customer.manage");
  return (
    <PageCard
      title={
        <Space>
          <Link href="/page/master/customers"><ArrowLeftOutlined /></Link>
          <span>{c.code}</span>
          <span style={{ fontWeight: 400 }}>{c.displayName}</span>
          <Tag color={PRODUCT_STATUS[c.status]?.color}>{PRODUCT_STATUS[c.status]?.label}</Tag>
          {c.credit?.onHold && <Tag color="red">{tr("ระงับการขาย")}</Tag>}
        </Space>
      }
      extra={
        <Space>
          {c.legacyCode && <Tag color="gold">{tr("Membersoft: {0}", c.legacyCode)}</Tag>}
          <Tag>{c.priceLevel?.code}</Tag>
          <Link href={`/page/master/special-prices?customer=${c.id}`}><Button icon={<TagsOutlined />}>{tr("ราคาพิเศษ")}</Button></Link>
        </Space>
      }
    >
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: "general", label: tr("ข้อมูลทั่วไป"), children: <GeneralTab c={c} refs={refs} canEdit={canEdit} onSaved={reload} /> },
          { key: "address", label: tr("ที่อยู่ ({0}) & ผู้ติดต่อ ({1})", (c.party?.addresses || []).length, (c.party?.contacts || []).length), children: <AddressesContacts owner="customers" id={c.id} party={c.party || {}} canEdit={canEdit} onChanged={reload} /> },
          { key: "credit", label: tr("เครดิต & กลุ่ม"), children: <CreditTab c={c} refs={refs} canCredit={can("customer_credit.manage")} canEdit={canEdit} onSaved={reload} /> },
          ...(can("audit.view") ? [{ key: "history", label: tr("ประวัติ"), children: <AuditHistory scope="CUSTOMER" scopeRef={c.id} reloadKey={c} /> }] : []),
        ]}
      />
    </PageCard>
  );
}
