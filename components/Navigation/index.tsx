"use client";
import { LangSwitch } from "@/app/lib/pif/lang-switch";
import { NotifyBell } from "@/app/lib/pif/notify-bell";
import Image from "next/image";
import { Button, Drawer, Dropdown, Menu } from "antd";
import { Header } from "antd/es/layout/layout";
import MenuNav, { menuSider } from "@/config/menu";
import {
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
} from "@ant-design/icons";
import React, { useState } from "react";
import { tr } from "@/app/lib/pif/i18n";
import { UI } from "@/config/theme";
import { UserProfileType } from "@/types";
import { signIn, useSession } from "next-auth/react";

interface Prop {
  collapsed: boolean;
  setCollapsed: (setCollapsed: boolean) => void;
  selectedKeys: string[];
  openKeys: string[];
  user: UserProfileType;
}

const Navigation: React.FC<Prop> = ({
  collapsed,
  setCollapsed,
  selectedKeys,
  openKeys,
  user,
}) => {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      signIn();
    },
  });

  const toggle = (
    <Button
      type="text"
      aria-label={tr("เปิด/ปิดเมนู")}
      icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
      style={{ fontSize: 18, width: 56, height: 56, color: "white" }}
    />
  );

  return (
    <>
      <Header className="flex justify-between items-center w-full" style={{ backgroundColor: UI.primary, height: 56, lineHeight: "56px", padding: 0 }}>
        <div className="hidden md:block">{React.cloneElement(toggle, { onClick: () => setCollapsed(!collapsed) })}</div>
        <div className="flex md:hidden items-center min-w-0">
          {React.cloneElement(toggle, { icon: <MenuOutlined />, onClick: () => setOpen(true) })}
        </div>

        {user && (
          <div className="pr-3 md:pr-6 flex items-center gap-3 md:gap-4 min-w-0">
            <NotifyBell />
            <LangSwitch />
            <Dropdown menu={{ items: MenuNav }} trigger={["click"]}>
              <a onClick={(e) => e.preventDefault()} className="text-white hover:text-white/80 flex items-center gap-2 min-w-0">
                <UserOutlined />
                <span className="truncate max-w-[9rem] md:max-w-[16rem]">{user.fullName}</span>
              </a>
            </Dropdown>
          </div>
        )}
      </Header>
      <Drawer
        styles={{ body: { padding: 0 } }}
        title={
          <div className="flex justify-center">
            <Image width={0} height={0} sizes="100vw" style={{ width: 100, height: "auto" }} src="/sangthong.png" alt="Sangthong" />
          </div>
        }
        placement="left"
        onClose={() => setOpen(false)}
        open={open}
        width={280}
      >
        <Menu
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          style={{ borderRight: 0 }}
          items={menuSider(session?.user)}
          onClick={() => setOpen(false)}
        />
      </Drawer>
    </>
  );
};

export default Navigation;
