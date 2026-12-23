"use client";

import React, { useEffect, useState } from "react";
import { redirect, usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import { Layout, Breadcrumb, Button } from "antd";
import { PrinterOutlined } from "@ant-design/icons";
import { itemBreadcrumbMenu } from "@/config/menu";
import { SideMenu } from "@/components/Navigation/side-menu";
import { tr } from "@/app/lib/pif/i18n";
import { signIn, useSession } from "next-auth/react";
import { UserProfileType } from "@/types";
import config from "@/config";
import { useRefreshToken } from "../lib/axios/hooks/useRefreshToken";
import Image from "next/image";
export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      signIn();
    },
  });

  if (session?.user.module.length === 0) {
    redirect("/authorized");
  }

  const refreshToken = useRefreshToken();

  useEffect(() => {
    if (session) {
      const renewTokenTask = setInterval(async () => {
        await refreshToken();
      }, config.refreshTokenIntervalInSeconds);
      return () => {
        clearTimeout(renewTokenTask);
      };
    }
  }, []);

  const [collapsed, setCollapsed] = useState(false);
  const { Content, Sider } = Layout;
  const pathname = usePathname();

  if (!session) {
    return <div className="flex justify-center items-center h-screen"></div>;
  }


  return (
    <Layout className="min-h-screen h-full">
      <Sider
        width={240}
        trigger={null}
        collapsible
        collapsed={collapsed}
        theme="light"
        className="hidden md:block no-print"
        style={{ position: "sticky", top: 0, height: "100vh", overflowY: "auto", borderRight: "1px solid #e5e9e8" }}
      >
        <div className="flex justify-center py-4">
          <Image
            width={0}
            height={0}
            sizes="100vw"
            // สูงตายตัว (สัดส่วนรูป 740×495) — ไม่ให้เมนูเด้งลงตอนรูปโหลดเสร็จ
            style={{ width: collapsed ? 50 : 100, height: collapsed ? 34 : 67 }}
            src="/sangthong.png"
            alt="Sangthong"
          />
        </div>
        {session.user && (
          <SideMenu user={session.user} pathname={pathname} collapsed={collapsed} />
        )}
      </Sider>
      <Layout>
        <div className="w-full no-print">
          <Navigation
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            pathname={pathname}
            user={session.user as UserProfileType}
          />
        </div>
        {/* breadcrumb + ปุ่มพิมพ์ — ซ่อนบนมือถือ (หน้ามือถือไม่ใช้พิมพ์ และเมนูอยู่ในปุ่มซ้ายบนแล้ว) */}
        <div className="hidden md:flex justify-between items-center gap-3 w-full bg-white px-4 py-2 mb-3 no-print" style={{ borderBottom: "1px solid #e5e9e8" }}>
          <Breadcrumb items={itemBreadcrumbMenu(pathname)} />
          {/* ทุกหน้าพิมพ์รายงานได้ (ซ่อนเมนู/ปุ่มอัตโนมัติตอนพิมพ์ — ดู globals.css) */}
          <Button size="small" icon={<PrinterOutlined />} onClick={() => window.print()}>{tr("พิมพ์หน้านี้")}</Button>
        </div>
        <Content className="app-content">{children}</Content>
      </Layout>
    </Layout>
  );
}
