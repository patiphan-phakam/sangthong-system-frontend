"use client";
import { tr } from "@/app/lib/pif/i18n";
import { Button, Result, Spin } from "antd";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";
export default function Page() {
  const [loading, setLoading] = useState<boolean>(true);
  useEffect(() => {
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spin />
      </div>
    );
  }

  return (
    <Result
      status="404"
      title={tr("ไม่มีสิทธิ์เข้าหน้านี้")}
      subTitle={tr("ไม่มีสิทธิเข้าถึงระบบ")}
      extra={
        <Button
          type="primary"
          onClick={() => signOut({ callbackUrl: "/", redirect: true })}
        >{tr("เข้าสู่ระบบ")}</Button>
      }
    />
  );
}
