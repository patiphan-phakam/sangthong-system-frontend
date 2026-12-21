"use client";
// ข้อมูลของผู้แทน: ข้อมูลติดต่อ (แก้เองได้), บริษัท/แผนกที่ผูก (ร้านเป็นคนแก้), เปลี่ยนรหัสผ่าน
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { IdcardOutlined, LockOutlined, ShopOutlined, UserOutlined } from "@ant-design/icons";
import { Button, Col, Form, Input, List, message, Row, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PartnerShell, useRepMe } from "../shell";
import { PageHeader, Section } from "../ui";

function Profile() {
  const { me, reload } = useRepMe();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [pwForm] = Form.useForm();
  if (!me) return null;
  const save = async (v: any) => {
    setBusy(true);
    try {
      await partnerApi.post("/me", v);
      message.success(tr("บันทึกแล้ว"));
      reload();
    } catch (e: any) {
      message.error(trMsg(e?.response?.data?.message) || tr("บันทึกไม่สำเร็จ"));
    }
    setBusy(false);
  };
  const changePw = async (v: any) => {
    try {
      await partnerApi.post("/password", { current: v.current, password: v.password });
      message.success(tr("เปลี่ยนรหัสผ่านแล้ว — เครื่องอื่นต้องเข้าสู่ระบบใหม่"));
      pwForm.resetFields();
    } catch (e: any) {
      if (e?.response?.status === 401) return router.replace("/partner/login");
      message.error(trMsg(e?.response?.data?.message) || tr("เปลี่ยนรหัสผ่านไม่สำเร็จ"));
    }
  };
  return (
    <>
    <PageHeader icon={<UserOutlined />} title={tr("ข้อมูลของฉัน")} subtitle={`${me.displayName} · ${tr("ชื่อผู้ใช้")} ${me.username}`} />
    <Row gutter={16}>
      <Col xs={24} md={14}>
        <Section icon={<IdcardOutlined />} title={tr("ข้อมูลติดต่อ")}>
                    <Form layout="vertical" initialValues={me} onFinish={save}>
            <Row gutter={8}>
              <Col xs={24} sm={12}><Form.Item name="nickname" label={tr("ชื่อเล่น")}><Input maxLength={60} /></Form.Item></Col>
              <Col xs={24} sm={12}><Form.Item name="phone" label={tr("เบอร์โทร")}><Input maxLength={30} inputMode="tel" /></Form.Item></Col>
              <Col xs={24} sm={12}><Form.Item name="lineId" label="LINE ID"><Input maxLength={80} /></Form.Item></Col>
              <Col xs={24} sm={12}><Form.Item name="email" label={tr("อีเมล")}><Input maxLength={120} inputMode="email" /></Form.Item></Col>
              <Col xs={24}><Form.Item name="territory" label={tr("เขตที่ดูแล")}><Input maxLength={200} /></Form.Item></Col>
            </Row>
            <Button type="primary" htmlType="submit" loading={busy}>{tr("บันทึก")}</Button>
          </Form>
        </Section>
      </Col>
      <Col xs={24} md={10}>
        <Section icon={<ShopOutlined />} title={tr("บริษัท / แผนกที่ดูแล")}>
          <List size="small" dataSource={me.reps} locale={{ emptyText: tr("ยังไม่ได้ผูก — ติดต่อร้าน") }} renderItem={(r) => <List.Item>{r.supplierName} · {r.departmentName}<Typography.Text type="secondary"> ({r.repName})</Typography.Text></List.Item>} />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{tr("ต้องการเพิ่ม/เปลี่ยน ติดต่อร้าน")}</Typography.Text>
        </Section>
        <Section icon={<LockOutlined />} title={tr("เปลี่ยนรหัสผ่าน")}>
          <Form form={pwForm} layout="vertical" onFinish={changePw} requiredMark={false}>
            <Form.Item name="current" label={tr("รหัสผ่านเดิม")} rules={[{ required: true, message: tr("ใส่รหัสผ่านเดิม") }]}><Input.Password autoComplete="current-password" /></Form.Item>
            <Form.Item name="password" label={tr("รหัสผ่านใหม่")} extra={tr("อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข")} rules={[{ required: true, min: 8, message: tr("อย่างน้อย 8 ตัว") }]}><Input.Password autoComplete="new-password" /></Form.Item>
            <Button htmlType="submit">{tr("เปลี่ยนรหัสผ่าน")}</Button>
          </Form>
        </Section>
      </Col>
    </Row>
    </>
  );
}

export default function Page() {
  return <PartnerShell><Profile /></PartnerShell>;
}
