"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import { Layout, Menu, Breadcrumb, Spin } from "antd";
import { MenuSider } from "@/config/menu";
import { signIn, useSession } from "next-auth/react";
import { UserProfileType } from "@/types";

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

  const [collapsed, setCollapsed] = useState(false);
  const { Content, Sider } = Layout;
  const pathname = usePathname();
  const currentPath = pathname.split("/")[2];
  const itemBreadcrumb = MenuSider?.filter(
    (menu: any) => menu.key === currentPath
  ).map((item: any) => ({ title: item.label }));

  if (!session) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spin />
      </div>
    );
  }

  return (
    <Layout className=" h-screen">
      <Sider
        width={200}
        trigger={null}
        collapsible
        collapsed={collapsed}
        className="hidden md:block"
      >
        <div className="flex justify-center bg-white py-4">
          {/* <img src="/images/sangthong-logo.png" alt="logo-page" className={`${collapsed ? "w-14 h-auto" : "w-28 h-auto"}`} /> */}
        </div>
        <Menu
          mode="inline"
          defaultSelectedKeys={[currentPath]}
          style={{ height: "100%", borderRight: 0 }}
          items={MenuSider}
        />
      </Sider>
      <Layout>
        <div className="w-full">
          <Navigation
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            currentPath={currentPath}
            user={session.user as UserProfileType}
          />
        </div>
        {/* <div className="flext justify-col w-full h-14 bg-white shadow">
          <div className="mt-4 ml-4">
            <Breadcrumb items={itemBreadcrumb} />
          </div>
        </div> */}
        <Content
          style={{
            paddingBottom: 0,
            paddingTop: 20,
            paddingLeft: 10,
            paddingRight: 10,
            margin: 0,
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
