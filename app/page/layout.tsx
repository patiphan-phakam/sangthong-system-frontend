"use client";

import React, { useState } from "react";
import { redirect, usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import { Layout, Menu, Breadcrumb, Spin, ConfigProvider } from "antd";
import { menuSider, MenuSider } from "@/config/menu";
import { signIn, useSession } from "next-auth/react";
import { UserProfileType } from "@/types";
import Link from "next/link";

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
  ).map((item: any) => {
    if (item.children && item.children.length > 1) {
      const currentPath = pathname.split("/")[3];
      const childPath = item?.children.find(
        (x: any) => x.label.toLowerCase() === currentPath.toLocaleLowerCase()
      );
      return [
        { title: <Link href={"/page"}>Home</Link> },
        { title: item.label },
        { title: childPath.label },
      ];
    }
    return [{ title: <Link href={"/page"}>Home</Link> }, { title: item.label }];
  });

  if (!session) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spin />
      </div>
    );
  }

  if (session.user.module.length === 0) {
    redirect("/authorized");
  }

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#00a191",
          colorLink: "#00a191",
          borderRadius: 2,
        },
      }}
    >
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
          {session.user && (
            <Menu
              mode="inline"
              defaultSelectedKeys={[currentPath]}
              style={{ height: "100%", borderRight: 0 }}
              items={menuSider(session?.user)}
            />
          )}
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
          <div className="flext justify-col w-full h-10 bg-white shadow mb-3">
            <div className="mt-2 ml-2">
              <Breadcrumb items={itemBreadcrumb[0]} />
            </div>
          </div>
          <Content
            style={{
              paddingBottom: 0,
              paddingTop: 0,
              paddingLeft: 10,
              paddingRight: 10,
              margin: 0,
            }}
          >
            {children}
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
