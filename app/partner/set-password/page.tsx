"use client";
// ตั้งรหัสผ่านจากลิงก์ที่ร้านส่งให้ (/partner/set-password#<token>) — token อยู่หลัง # จึงไม่ถูกส่งไป server ใน URL
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { dateTime } from "@/app/lib/pif/labels";
import { Alert, Button, Card, Form, Input, Result, Spin, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PartnerPlain } from "../shell";

export default function SetPassword() {
  const router = useRouter();
  const [token, setToken] = useState<string>();
  const [info, setInfo] = useState<any>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = window.location.hash.replace(/^#/, "");
    setToken(t);
    if (!t) return void setError(tr("ลิงก์ไม่ครบ — เปิดจากลิงก์ที่ร้านส่งให้อีกครั้ง"));
    partnerApi.post("/invite/check", { token: t }).then((r) => setInfo(r.data)).catch((e) => setError(trMsg(e?.response?.data?.message) || tr("ลิงก์ใช้ไม่ได้")));
  }, []);
  const submit = async (v: { password: string }) => {
    setBusy(true);
    try {
      await partnerApi.post("/invite/accept", { token, password: v.password });
      window.history.replaceState(null, "", "/partner/set-password");
      router.replace("/partner");
    } catch (e: any) {
      setError(trMsg(e?.response?.data?.message) || tr("ตั้งรหัสผ่านไม่สำเร็จ"));
    }
    setBusy(false);
  };
  if (error && !info) return <PartnerPlain><Result status="warning" title={error} /></PartnerPlain>;
  if (!info) return <Spin size="large" style={{ display: "block", margin: "120px auto" }} />;
  return (
    <PartnerPlain>
      <Card>
        <Typography.Title level={4} style={{ marginTop: 0 }}>{tr("ตั้งรหัสผ่าน")}</Typography.Title>
        <Typography.Paragraph>{info.displayName} — {tr("ชื่อผู้ใช้")} <b>{info.username}</b></Typography.Paragraph>
        <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>{tr("ลิงก์นี้ใช้ได้ครั้งเดียว ถึง {0}", dateTime(info.expiresAt))}</Typography.Paragraph>
        {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item name="password" label={tr("รหัสผ่านใหม่")} extra={tr("อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข")} rules={[{ required: true, min: 8, message: tr("อย่างน้อย 8 ตัว") }]}>
            <Input.Password autoComplete="new-password" size="large" />
          </Form.Item>
          <Form.Item name="confirm" label={tr("ยืนยันรหัสผ่าน")} dependencies={["password"]} rules={[{ required: true, message: tr("ใส่อีกครั้ง") }, ({ getFieldValue }) => ({ validator: (_, v) => (v === getFieldValue("password") ? Promise.resolve() : Promise.reject(new Error(tr("รหัสผ่านไม่ตรงกัน")))) })]}>
            <Input.Password autoComplete="new-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={busy}>{tr("ตั้งรหัสผ่านและเข้าสู่ระบบ")}</Button>
        </Form>
      </Card>
    </PartnerPlain>
  );
}
