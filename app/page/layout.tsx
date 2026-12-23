"use client";

import React, { useEffect, useState } from "react";
import { redirect, usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import { Layout, Menu, Breadcrumb, Button } from "antd";
import { PrinterOutlined } from "@ant-design/icons";
import { itemBreadcrumbMenu, menuKeysFor, menuSider } from "@/config/menu";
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
  // ไฮไลต์เมนูของหน้าปัจจุบัน + กางกลุ่มของมัน (เปลี่ยนหน้าแล้วตามด้วย) — ผู้ใช้กาง/หุบกลุ่มอื่นเองได้
  const keys = menuKeysFor(pathname);
  const [openKeys, setOpenKeys] = useState<string[]>(keys.open);
  useEffect(() => {
    if (keys.open[0]) setOpenKeys((o) => (o.includes(keys.open[0]) ? o : [...o, keys.open[0]]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.open[0]]);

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
            style={{ width: collapsed ? 50 : 100, height: "auto" }}
            src="/sangthong.png"
            alt="Sangthong"
          />
        </div>
        {session.user && (
          <Menu
            mode="inline"
            selectedKeys={keys.selected}
            openKeys={collapsed ? undefined : openKeys}
            onOpenChange={setOpenKeys}
            style={{ borderRight: 0 }}
            items={menuSider(session?.user)}
          />
        )}
      </Sider>
      <Layout>
        <div className="w-full no-print">
          <Navigation
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            selectedKeys={keys.selected}
            openKeys={keys.open}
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
