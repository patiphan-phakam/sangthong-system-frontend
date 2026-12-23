"use client";
// ลูกค้า (master-data): ค้นด้วยรหัส / รหัส Membersoft / ชื่อ / เลขภาษี / เบอร์ · สร้างพร้อมที่อยู่จัดส่ง (พิกัด) และผู้ติดต่อ
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Button, Col, Drawer, Form, Input, Row, Select, Space, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { PRODUCT_STATUS, useRefs } from "@/app/lib/pif/master";
import { addressBody, AddressFormFields, ContactFormFields, PartyFormFields } from "@/app/lib/pif/party";

export default function MasterCustomersPage() {
  const api = usePif();
  const router = useRouter();
  const { can } = usePerms("master");
  const refs = useRefs(["customer-type", "price-level", "sales-channel"]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useLoad<{ total: number; rows: any[] }>(() => (api.ready ? api.master.get("/customers", { params: { q: q || undefined, take: 20, skip: (page - 1) * 20 } }) : null), [api, q, page]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [aForm] = Form.useForm();
  const [cForm] = Form.useForm();

  const start = () => {
    form.resetFields();
    aForm.resetFields();
    cForm.resetFields();
    form.setFieldsValue({ kind: "org", customerType: refs["customer-type"]?.[0]?.code, priceLevel: "P1" });
    aForm.setFieldsValue({ kind: "shipping", isDefault: true });
    setOpen(true);
  };

  const create = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const a = aForm.getFieldsValue();
    const c = cForm.getFieldsValue();
    const body: any = { ...v, displayName: v.displayName || undefined, taxId: v.taxId || null, branchNo: v.branchNo || null, legacyCode: v.legacyCode || null, defaultChannel: v.defaultChannel || null };
    if (a.line1) {
      const av = await aForm.validateFields().catch(() => null);
      if (!av) return;
      body.addresses = [addressBody(av)];
    }
    if (c.name) {
      const cv = await cForm.validateFields().catch(() => null);
      if (!cv) return;
      body.contacts = [Object.fromEntries(Object.entries(cv).map(([k, x]) => [k, x === "" || x === undefined ? null : x]))];
    }
    const r: any = await run(api.master.post("/customers", body), tr("สร้างลูกค้าแล้ว"));
    if (r) {
      setOpen(false);
      router.push(`/page/master/customers/${r.id}`);
    }
  };

  return (
    <div>
      <PageCard title={tr("ลูกค้า")} extra={can("customer.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={start}>{tr("เพิ่มลูกค้า")}</Button>}>
        <Input.Search allowClear placeholder={tr("รหัส / รหัส Membersoft / ชื่อ / เลขภาษี / เบอร์โทร")} style={{ width: 460 }} onSearch={(v) => { setPage(1); setQ(v.trim()); }} />
      </PageCard>
      <PageCard title={tr("ลูกค้า {0} ราย", list.data?.total ?? 0)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          size="middle"
          loading={list.loading}
          dataSource={list.data?.rows || []}
          pagination={{ current: page, pageSize: 20, total: list.data?.total || 0, onChange: setPage, showSizeChanger: false }}
          onRow={(r: any) => ({ onDoubleClick: () => router.push(`/page/master/customers/${r.id}`) })}
          columns={[
            { title: tr("รหัส"), dataIndex: "code", width: 110, render: (v, r: any) => <Link href={`/page/master/customers/${r.id}`}>{v}</Link> },
            { title: tr("รหัส Membersoft"), dataIndex: "legacyCode", width: 140, render: (v) => v || "-" },
            { title: tr("ชื่อ"), dataIndex: "displayName" },
            { title: tr("ประเภทลูกค้า"), render: (_, r: any) => r.customerType?.name || "-" },
            { title: tr("ระดับราคา"), render: (_, r: any) => (r.priceLevel ? <Tag>{r.priceLevel.code}</Tag> : "-") },
            { title: tr("สถานะ"), dataIndex: "status", width: 100, render: (v) => <Tag color={PRODUCT_STATUS[v]?.color}>{PRODUCT_STATUS[v]?.label || v}</Tag> },
          ]}
        />
      </PageCard>

      <Drawer
        title={tr("เพิ่มลูกค้า")}
        width={860}
        open={open}
        onClose={() => setOpen(false)}
        keyboard={false}
        maskClosable={false}
        destroyOnClose
        extra={<Space><Button onClick={() => setOpen(false)}>{tr("ยกเลิก")}</Button><Button type="primary" onClick={create}>{tr("บันทึก")}</Button></Space>}
      >
        <Form form={form} layout="vertical">
          <PartyFormFields />
          <Row gutter={12}>
            <Col span={6}><Form.Item name="customerType" label={tr("ประเภทลูกค้า")} rules={[{ required: true }]}><Select options={(refs["customer-type"] || []).map((t) => ({ value: t.code, label: t.name || t.code }))} /></Form.Item></Col>
            <Col span={6}><Form.Item name="priceLevel" label={tr("ระดับราคาปกติ")} rules={[{ required: true }]}><Select options={(refs["price-level"] || []).map((l) => ({ value: l.code, label: `${l.code} · ${l.name}` }))} /></Form.Item></Col>
            <Col span={6}><Form.Item name="defaultChannel" label={tr("ช่องทางหลัก")}><Select allowClear options={(refs["sales-channel"] || []).map((c) => ({ value: c.code, label: c.name || c.code }))} /></Form.Item></Col>
            <Col span={6}><Form.Item name="legacyCode" label={tr("รหัส Membersoft")}><Input maxLength={30} /></Form.Item></Col>
            <Col span={8}><Form.Item name="salesRepUser" label={tr("พนักงานขาย (username)")}><Input maxLength={100} /></Form.Item></Col>
            <Col span={16}><Form.Item name="note" label={tr("หมายเหตุ")}><Input maxLength={2000} /></Form.Item></Col>
          </Row>
        </Form>
        <Typography.Title level={5}>{tr("ที่อยู่จัดส่ง (ไม่บังคับ — เพิ่มทีหลังได้)")}</Typography.Title>
        <Form form={aForm} layout="vertical"><AddressFormFields form={aForm} /></Form>
        <Typography.Title level={5}>{tr("ผู้ติดต่อ (ไม่บังคับ)")}</Typography.Title>
        <Form form={cForm} layout="vertical"><ContactFormFields /></Form>
      </Drawer>
    </div>
  );
}
