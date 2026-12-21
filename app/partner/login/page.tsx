"use client";
// เข้าสู่ระบบผู้แทน (บัญชีที่ร้านสร้างให้ — ไม่ใช่บัญชีพนักงาน)
import { tr, trMsg } from "@/app/lib/pif/i18n";
import { partnerApi } from "@/app/lib/pif/rep-api";
import { Alert, Button, Form, Input, Typography } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PartnerPlain, SHOP_NAME } from "../shell";

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const submit = async (v: { username: string; password: string }) => {
    setBusy(true);
    setError(undefined);
    try {
      await partnerApi.post("/login", v);
      router.replace(next && next.startsWith("/partner") ? next : "/partner");
    } catch (e: any) {
      setError(trMsg(e?.response?.data?.message) || tr("เข้าสู่ระบบไม่สำเร็จ"));
    }
    setBusy(false);
  };
  return (
    <PartnerPlain>
      <>
        <Typography.Title level={3} style={{ marginTop: 0, marginBottom: 4 }}>{tr("เข้าสู่ระบบผู้แทน")}</Typography.Title>
        <Typography.Paragraph type="secondary">{SHOP_NAME} — {tr("สำหรับผู้แทน / เซลล์ของบริษัท")}</Typography.Paragraph>
        {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item name="username" label={tr("ชื่อผู้ใช้")} rules={[{ required: true, message: tr("ใส่ชื่อผู้ใช้") }]}>
            <Input autoComplete="username" autoCapitalize="none" size="large" />
          </Form.Item>
          <Form.Item name="password" label={tr("รหัสผ่าน")} rules={[{ required: true, message: tr("ใส่รหัสผ่าน") }]}>
            <Input.Password autoComplete="current-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={busy}>{tr("เข้าสู่ระบบ")}</Button>
        </Form>
        <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 13 }}>{tr("ลืมรหัสผ่าน หรือยังไม่มีบัญชี — ติดต่อร้านเพื่อขอลิงก์ตั้งรหัสผ่าน")}</Typography.Paragraph>
      </>
    </PartnerPlain>
  );
}

export default function Page() {
  return <Suspense><Login /></Suspense>;
}
