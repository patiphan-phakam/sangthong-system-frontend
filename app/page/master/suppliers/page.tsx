"use client";
// ผู้ขาย (master-data — ตัวตนกลาง): ค้นด้วยรหัส / รหัส Membersoft / ชื่อ / เลขภาษี · สร้างพร้อมที่อยู่และผู้ติดต่อ
// (ผู้ขายฝั่งจัดซื้อเดิมยังอยู่ที่ service purchasing — หน้านี้คือทะเบียนกลางที่จะใช้แทนต่อไป)
import { tr } from "@/app/lib/pif/i18n";
import { PlusOutlined } from "@ant-design/icons";
import { Button, Drawer, Form, Input, Space, Table, Tag, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { run, useLoad, usePif, usePerms } from "@/app/lib/pif/api";
import { PageCard } from "@/app/lib/pif/page-card";
import { PRODUCT_STATUS, useRefs } from "@/app/lib/pif/master";
import { SupplierFormFields, supplierBody } from "./supplier-form";
import { addressBody, AddressFormFields, ContactFormFields, PartyFormFields } from "@/app/lib/pif/party";

export default function MasterSuppliersPage() {
  const api = usePif();
  const router = useRouter();
  const { can } = usePerms("master");
  const refs = useRefs(["tax-code"]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useLoad<{ total: number; rows: any[] }>(() => (api.ready ? api.master.get("/suppliers", { params: { q: q || undefined, take: 20, skip: (page - 1) * 20 } }) : null), [api, q, page]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [aForm] = Form.useForm();
  const [cForm] = Form.useForm();

  const start = () => {
    form.resetFields();
    aForm.resetFields();
    cForm.resetFields();
    form.setFieldsValue({ kind: "org", vatRegistered: true });
    aForm.setFieldsValue({ kind: "office", isDefault: true });
    setOpen(true);
  };

  const create = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body: any = { ...supplierBody(v), displayName: v.displayName || undefined };
    if (aForm.getFieldValue("line1")) {
      const av = await aForm.validateFields().catch(() => null);
      if (!av) return;
      body.addresses = [addressBody(av)];
    }
    if (cForm.getFieldValue("name")) {
      const cv = await cForm.validateFields().catch(() => null);
      if (!cv) return;
      body.contacts = [Object.fromEntries(Object.entries(cv).map(([k, x]) => [k, x === "" || x === undefined ? null : x]))];
    }
    const r: any = await run(api.master.post("/suppliers", body), tr("สร้างผู้ขายแล้ว"));
    if (r) {
      setOpen(false);
      router.push(`/page/master/suppliers/${r.id}`);
    }
  };

  return (
    <div>
      <PageCard title={tr("ผู้ขาย")} extra={can("supplier.manage") && <Button type="primary" icon={<PlusOutlined />} onClick={start}>{tr("เพิ่มผู้ขาย")}</Button>}>
        <Input.Search allowClear placeholder={tr("รหัส / รหัส Membersoft / ชื่อ / เลขภาษี")} style={{ width: 420 }} onSearch={(v) => { setPage(1); setQ(v.trim()); }} />
      </PageCard>
      <PageCard title={tr("ผู้ขาย {0} ราย", list.data?.total ?? 0)}>
        <Table scroll={{ x: "max-content" }}
          rowKey="id"
          size="middle"
          loading={list.loading}
          dataSource={list.data?.rows || []}
          pagination={{ current: page, pageSize: 20, total: list.data?.total || 0, onChange: setPage, showSizeChanger: false }}
          onRow={(r: any) => ({ onDoubleClick: () => router.push(`/page/master/suppliers/${r.id}`) })}
          columns={[
            { title: tr("รหัส"), dataIndex: "code", width: 110, render: (v, r: any) => <Link href={`/page/master/suppliers/${r.id}`}>{v}</Link> },
            { title: tr("รหัส Membersoft"), dataIndex: "legacyCode", width: 140, render: (v) => v || "-" },
            { title: tr("ชื่อ"), dataIndex: "displayName" },
            { title: "VAT", dataIndex: "vatRegistered", width: 70, render: (v) => (v ? <Tag color="blue">VAT</Tag> : "-") },
            { title: tr("เครดิต (วัน)"), dataIndex: "paymentTermDays", align: "right", render: (v) => v ?? "-" },
            { title: tr("ส่งของภายใน (วัน)"), dataIndex: "leadTimeDays", align: "right", render: (v) => v ?? "-" },
            { title: tr("สถานะ"), dataIndex: "status", width: 100, render: (v) => <Tag color={PRODUCT_STATUS[v]?.color}>{PRODUCT_STATUS[v]?.label || v}</Tag> },
          ]}
        />
      </PageCard>

      <Drawer
        title={tr("เพิ่มผู้ขาย")}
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
          <SupplierFormFields taxCodes={refs["tax-code"] || []} />
        </Form>
        <Typography.Title level={5}>{tr("ที่อยู่ (ไม่บังคับ — เพิ่มทีหลังได้)")}</Typography.Title>
        <Form form={aForm} layout="vertical"><AddressFormFields form={aForm} /></Form>
        <Typography.Title level={5}>{tr("ผู้ติดต่อ / ผู้แทน (ไม่บังคับ)")}</Typography.Title>
        <Form form={cForm} layout="vertical"><ContactFormFields /></Form>
      </Drawer>
    </div>
  );
}
