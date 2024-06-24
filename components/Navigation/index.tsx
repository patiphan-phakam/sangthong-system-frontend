"use client";

import { Button, Drawer, Dropdown, Menu, Space } from "antd";
import { Header } from "antd/es/layout/layout";
import MenuNav, { MenuSider } from "@/config/menu";
import { MenuFoldOutlined, MenuUnfoldOutlined, UserOutlined } from "@ant-design/icons";
import { useState } from "react";

interface Prop {
  collapsed: boolean;
  setCollapsed: (setCollapsed: boolean) => void;
  currentPath: string;
}

const Navigation: React.FC<Prop> = ({ collapsed, setCollapsed, currentPath }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Header className="flex justify-between w-full bg-gray-500 shadow p-0">
        <div className="hidden md:block">
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{
              fontSize: "16px",
              width: 64,
              height: 64,
              color: "white",
            }}
          />
        </div>
        <div className="block md:hidden">
          <Button
            type="text"
            icon={open ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setOpen(!open)}
            style={{
              fontSize: "16px",
              width: 64,
              height: 64,
              color: "white",
            }}
          />
        </div>

        <div className="pr-8">
          <Dropdown menu={{ items: MenuNav }} className="text-white hover:text-zinc-300">
            <a onClick={(e) => e.preventDefault()}>
              <Space>
                <UserOutlined />
                username
              </Space>
            </a>
          </Dropdown>
        </div>
      </Header>
      <Drawer
        title={
          <div className="flex justify-center bg-white ">
            <img src="/images/sangthong-logo.png" alt="logo-page" className={`w-16 h-auto`} />
          </div>
        }
        placement="left"
        onClose={() => setOpen(!open)}
        open={open}
        width={200}
      >
        <Menu
          mode="inline"
          defaultSelectedKeys={[currentPath]}
          style={{ height: "100%", borderRight: 0 }}
          items={MenuSider}
          onClick={() => setOpen(!open)}
        />
      </Drawer>
    </>
  );
};

export default Navigation;
