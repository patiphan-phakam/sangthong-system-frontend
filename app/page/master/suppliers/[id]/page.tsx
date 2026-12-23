"use client";
// รายละเอียดผู้ขาย: ข้อมูลทั่วไป · ที่อยู่ & ผู้ติดต่อ · บัญชีธนาคาร (ขอ → อีกคนอนุมัติ) · สินค้าของผู้ขาย
import { tr } from "@/app/lib/pif/i18n";
import { ArrowLeftOutlined, CheckOutlined, CloseOutlined, EditOutlined, PlusOutlined, StarFilled } from "@ant-design/icons";
import { Alert, AutoComplete, Button, Col, Form, Input, InputNumber, Modal, Row, Select, Space, Spin, Switch, Table, Tabs, Tag, Typography } from "antd";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { dateTime } from "@/app/lib/pif/labels";
import { fmtQty, MasterProductPicker, PRODUCT_STATUS, useRefs } from "@/app/lib/pif/master";
import { AuditHistory } from "@/app/lib/pif/audit-history";
import { PageCard } from "@/app/lib/pif/page-card";
import { AddressesContacts, PartyFormFields } from "@/app/lib/pif/party";
import { SupplierFormFields, supplierBody } from "../supplier-form";

const BANKS = ["BBL", "KBANK", "KTB", "SCB", "BAY", "TTB", "GSB", "BAAC", "UOB", "CIMB", "LHB", "KKP", "TISCO", "GHB", "ICBC"];
const APPROVAL: Record<string, { label: string; color: string }> = { pending: { label: tr("รออนุมัติ"), color: "orange" }, approved: { label: tr("อนุมัติแล้ว"), color: "green" }, rejected: { label: tr("ไม่อนุมัติ"), color: "red" } };

function GeneralTab({ s, taxCodes, canEdit, onSaved }: { s: any; taxCodes: any[]; canEdit: boolean; onSaved: () => void }) {
  const api = usePif();
  const [form] = Form.useForm();
  useEffect(() => {
    form.setFieldsValue({
      kind: s.party?.kind,
      legalName: s.party?.legalName,
      taxId: s.party?.taxId,
      branchNo: s.party?.branchNo,
      displayName: s.displayName,
      legacyCode: s.legacyCode,
      vatRegistered: s.vatRegistered,
      defaultPurchaseTax: s.purchaseTax?.code,
      paymentTermDays: s.paymentTermDays,
      leadTimeDays: s.leadTimeDays,
      minOrderAmount: s.minOrderAmount === null ? null : Number(s.minOrderAmount),
      status: s.status,
    });
  }, [s, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.master.patch(`/suppliers/${s.id}`, { ...supplierBody(v), displayName: v.displayName || v.legalName, version: s.version }), tr("บันทึกแล้ว"))) onSaved();
  };
  return (
    <Form form={form} layout="vertical" disabled={!canEdit}>
      <PartyFormFields />
      <SupplierFormFields taxCodes={taxCodes} withStatus />
      {canEdit && <Button type="primary" onClick={save}>{tr("บันทึก")}</Button>}
      <Typography.Paragraph type="secondary" style={{ marginTop: 12, fontSize: 12 }}>{tr("แก้ล่าสุด {0} · version {1}", dateTime(s.updatedAt), s.version)}</Typography.Paragraph>
    </Form>
  );
}

function BankTab({ s, canRequest, canApprove, onChanged }: { s: any; canRequest: boolean; canApprove: boolean; onChanged: () => void }) {
  const api = usePif();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const request = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    if (await run(api.master.post(`/suppliers/${s.id}/bank-accounts`, v), tr("ส่งคำขอแล้ว — รออีกคนอนุมัติ"))) {
      setOpen(false);
      onChanged();
    }
  };
  const decide = (b: any, approve: boolean) => {
    let reason = "";
    Modal.confirm({
      title: approve ? tr("อนุมัติบัญชี {0} {1}", b.bankCode, b.accountNo) : tr("ไม่อนุมัติบัญชี {0} {1}", b.bankCode, b.accountNo),
      content: (
        <>
          <p>{tr("ตรวจชื่อบัญชีกับเอกสารของผู้ขายก่อน: {0}", b.accountName)}</p>
          <Input.TextArea rows={2} placeholder={tr("หมายเหตุ (ถ้ามี)")} onChange={(e) => (reason = e.target.value)} />
        </>
      ),
      okText: approve ? tr("อนุมัติ") : tr("ไม่อนุมัติ"),
      okButtonProps: { danger: !approve },
      cancelText: tr("ยกเลิก"),
      onOk: async () => (await run(api.master.post(`/bank-accounts/${b.id}/approve`, { approve, reason: reason || undefined }), tr("บันทึกแล้ว"))) && onChanged(),
    });
  };
  return (
    <div>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={tr("บัญชีรับเงินต้องมีคนขอและอีกคนอนุมัติ (คนขออนุมัติเองไม่ได้) — กันการเปลี่ยนบัญชีโดยไม่มีคนตรวจ · หน้านี้แสดงเลขบัญชีแค่ 4 ตัวท้าย")}
      />
      {canRequest && <Button icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => { form.resetFields(); form.setFieldsValue({ isDefault: true, accountName: s.party?.legalName }); setOpen(true); }}>{tr("ขอเพิ่มบัญชี")}</Button>}
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        pagination={false}
        dataSource={s.bankAccounts || []}
        columns={[
          { title: tr("ธนาคาร"), dataIndex: "bankCode" },
          { title: tr("เลขบัญชี"), dataIndex: "accountNo" },
          { title: tr("ชื่อบัญชี"), dataIndex: "accountName" },
          { title: tr("บัญชีหลัก"), dataIndex: "isDefault", render: (v) => (v ? <StarFilled style={{ color: "#faad14" }} /> : "") },
          { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={APPROVAL[v]?.color}>{APPROVAL[v]?.label || v}</Tag> },
          { title: tr("ขอโดย"), render: (_, b: any) => `${b.requestedBy} · ${dateTime(b.requestedAt)}` },
          { title: tr("พิจารณาโดย"), render: (_, b: any) => (b.approvedBy ? `${b.approvedBy} · ${dateTime(b.approvedAt)}` : "-") },
          {
            title: "",
            render: (_, b: any) =>
              canApprove && b.status === "pending" && (
                <Space>
                  <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => decide(b, true)}>{tr("อนุมัติ")}</Button>
                  <Button size="small" danger icon={<CloseOutlined />} onClick={() => decide(b, false)} />
                </Space>
              ),
          },
        ]}
      />
      <Modal title={tr("ขอเพิ่มบัญชีธนาคาร")} open={open} okText={tr("ส่งคำขอ")} cancelText={tr("ยกเลิก")} onOk={request} onCancel={() => setOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="bankCode" label={tr("ธนาคาร")} rules={[{ required: true, message: tr("เลือกธนาคาร") }]}>
            <AutoComplete options={BANKS.map((value) => ({ value }))} filterOption={(i, o) => String(o?.value).includes(i.toUpperCase())} />
          </Form.Item>
          <Form.Item name="accountNo" label={tr("เลขบัญชี")} rules={[{ required: true, pattern: /^[\d\s-]{6,30}$/, message: tr("ตัวเลข 6–20 หลัก") }]}><Input maxLength={30} /></Form.Item>
          <Form.Item name="accountName" label={tr("ชื่อบัญชี")} rules={[{ required: true, message: tr("ใส่ชื่อบัญชี") }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="isDefault" label={tr("เป็นบัญชีหลัก (เมื่ออนุมัติ)")} valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

function ProductsTab({ s, canEdit, onChanged }: { s: any; canEdit: boolean; onChanged: () => void }) {
  const api = usePif();
  const [editing, setEditing] = useState<any | "new" | null>(null);
  const [form] = Form.useForm();
  const productId = Form.useWatch("productId", form);
  const [units, setUnits] = useState<any[]>([]);
  useEffect(() => {
    if (!productId || !api.ready) return setUnits([]);
    api.master.get(`/products/${productId}`).then((r) => setUnits((r.data.units || []).filter((u: any) => u.status === "active")));
  }, [productId, api]);

  const open = (row: any | "new") => {
    setEditing(row);
    form.resetFields();
    if (row !== "new")
      form.setFieldsValue({
        productId: row.productId,
        purchaseUnitId: row.purchaseUnitId,
        supplierSku: row.supplierSku,
        supplierName: row.supplierName,
        moq: row.moq === null ? null : Number(row.moq),
        orderMultiple: row.orderMultiple === null ? null : Number(row.orderMultiple),
        leadTimeDays: row.leadTimeDays,
        minShelfLifeDays: row.minShelfLifeDays,
        isPreferred: row.isPreferred,
        status: row.status,
      });
    else form.setFieldsValue({ isPreferred: false });
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const { productId: pid, ...rest } = v;
    const body = Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, x === "" || x === undefined ? null : x]));
    if (await run(api.master.put(`/suppliers/${s.id}/products/${pid}`, body), tr("บันทึกแล้ว"))) {
      setEditing(null);
      onChanged();
    }
  };

  return (
    <div>
      {canEdit && <Button icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => open("new")}>{tr("เพิ่มสินค้าของผู้ขาย")}</Button>}
      <Table scroll={{ x: "max-content" }}
        rowKey="id"
        size="small"
        dataSource={s.products || []}
        pagination={{ pageSize: 20 }}
        columns={[
          { title: tr("สินค้า"), render: (_, r: any) => <Link href={`/page/master/products/${r.product?.id}`}>{r.product?.code} · {r.product?.nameTh}</Link> },
          { title: tr("รหัส/ชื่อฝั่งผู้ขาย"), render: (_, r: any) => [r.supplierSku, r.supplierName].filter(Boolean).join(" · ") || "-" },
          { title: tr("หน่วยซื้อ"), render: (_, r: any) => r.purchaseUnit?.uom?.nameTh || "-" },
          { title: "MOQ", align: "right", render: (_, r: any) => fmtQty(r.moq) },
          { title: tr("สั่งทีละ"), align: "right", render: (_, r: any) => fmtQty(r.orderMultiple) },
          { title: tr("ส่งภายใน (วัน)"), align: "right", dataIndex: "leadTimeDays", render: (v) => v ?? "-" },
          { title: tr("อายุคงเหลือขั้นต่ำ (วัน)"), align: "right", dataIndex: "minShelfLifeDays", render: (v) => v ?? "-" },
          { title: tr("ผู้ขายหลัก"), dataIndex: "isPreferred", render: (v) => (v ? <StarFilled style={{ color: "#faad14" }} /> : "") },
          { title: tr("สถานะ"), dataIndex: "status", render: (v) => <Tag color={PRODUCT_STATUS[v]?.color}>{PRODUCT_STATUS[v]?.label || v}</Tag> },
          { title: "", width: 50, render: (_, r: any) => canEdit && <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} /> },
        ]}
      />
      <Modal title={editing === "new" ? tr("เพิ่มสินค้าของผู้ขาย") : tr("แก้สินค้าของผู้ขาย")} open={!!editing} width={720} okText={tr("บันทึก")} cancelText={tr("ยกเลิก")} onOk={save} onCancel={() => setEditing(null)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={8}>
            <Col span={24}>
              <Form.Item name="productId" label={tr("สินค้า")} rules={[{ required: true, message: tr("เลือกสินค้า") }]}>
                {editing === "new" ? <MasterProductPicker onChange={() => form.setFieldsValue({ purchaseUnitId: undefined })} /> : <Select disabled options={[{ value: editing?.productId, label: `${editing?.product?.code} · ${editing?.product?.nameTh}` }]} />}
              </Form.Item>
            </Col>
            <Col span={8}><Form.Item name="purchaseUnitId" label={tr("หน่วยซื้อ")}><Select allowClear options={units.map((u) => ({ value: u.id, label: `${u.uom?.nameTh} (×${fmtQty(u.factorToBase)})` }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="supplierSku" label={tr("รหัสสินค้าฝั่งผู้ขาย")}><Input maxLength={60} /></Form.Item></Col>
            <Col span={8}><Form.Item name="supplierName" label={tr("ชื่อสินค้าฝั่งผู้ขาย")}><Input maxLength={250} /></Form.Item></Col>
            <Col span={6}><Form.Item name="moq" label={tr("สั่งขั้นต่ำ (หน่วยซื้อ)")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={6}><Form.Item name="orderMultiple" label={tr("สั่งทีละ")}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={6}><Form.Item name="leadTimeDays" label={tr("ส่งภายใน (วัน)")}><InputNumber min={0} precision={0} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={6}><Form.Item name="minShelfLifeDays" label={tr("อายุคงเหลือขั้นต่ำ (วัน)")}><InputNumber min={0} precision={0} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="isPreferred" label={tr("ผู้ขายหลักของสินค้านี้")} valuePropName="checked" extra={tr("ตั้งแล้ว ผู้ขายรายอื่นของสินค้านี้จะไม่เป็นหลัก")}><Switch /></Form.Item></Col>
            {editing !== "new" && <Col span={8}><Form.Item name="status" label={tr("สถานะ")}><Select options={Object.entries(PRODUCT_STATUS).map(([k, x]) => ({ value: k, label: x.label }))} /></Form.Item></Col>}
          </Row>
        </Form>
      </Modal>
    </div>
  );
}

export default function MasterSupplierPage() {
  const { id } = useParams() as { id: string };
  const api = usePif();
  const { can } = usePerms("master");
  const refs = useRefs(["tax-code"]);
  const { data: s, reload, loading } = useLoad<any>(() => (api.ready ? api.master.get(`/suppliers/${id}`) : null), [api, id]);
  const [tab, setTab] = useState("general");
  if (!s) return <PageCard title={tr("ผู้ขาย")}>{loading ? <Spin /> : tr("ไม่พบผู้ขาย")}</PageCard>;
  const canEdit = can("supplier.manage");
  const pending = (s.bankAccounts || []).filter((b: any) => b.status === "pending").length;
  return (
    <PageCard
      title={
        <Space>
          <Link href="/page/master/suppliers"><ArrowLeftOutlined /></Link>
          <span>{s.code}</span>
          <span style={{ fontWeight: 400 }}>{s.displayName}</span>
          <Tag color={PRODUCT_STATUS[s.status]?.color}>{PRODUCT_STATUS[s.status]?.label}</Tag>
        </Space>
      }
      extra={s.legacyCode && <Tag color="gold">{tr("Membersoft: {0}", s.legacyCode)}</Tag>}
    >
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: "general", label: tr("ข้อมูลทั่วไป"), children: <GeneralTab s={s} taxCodes={refs["tax-code"] || []} canEdit={canEdit} onSaved={reload} /> },
          { key: "address", label: tr("ที่อยู่ ({0}) & ผู้ติดต่อ ({1})", (s.party?.addresses || []).length, (s.party?.contacts || []).length), children: <AddressesContacts owner="suppliers" id={s.id} party={s.party || {}} canEdit={canEdit} onChanged={reload} /> },
          { key: "bank", label: <>{tr("บัญชีธนาคาร")}{pending > 0 && <Tag color="orange" style={{ marginLeft: 6 }}>{pending}</Tag>}</>, children: <BankTab s={s} canRequest={can("supplier_bank.request")} canApprove={can("supplier_bank.approve")} onChanged={reload} /> },
          { key: "products", label: tr("สินค้าของผู้ขาย ({0})", (s.products || []).length), children: <ProductsTab s={s} canEdit={canEdit} onChanged={reload} /> },
          ...(can("audit.view") ? [{ key: "history", label: tr("ประวัติ"), children: <AuditHistory scope="SUPPLIER" scopeRef={s.id} reloadKey={s} /> }] : []),
        ]}
      />
    </PageCard>
  );
}
