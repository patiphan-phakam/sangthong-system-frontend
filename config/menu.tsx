import {
  CarOutlined,
  // CreditCardOutlined,
  DashboardOutlined,
  // DownloadOutlined,
  // FileAddOutlined,
  // FileOutlined,
  FileTextOutlined,
  // FormOutlined,
  LogoutOutlined,
  // TagOutlined,
  // ToolOutlined,
  // UnorderedListOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { MenuProps } from "antd";
import Link from "next/link";
import React from "react";

const MenuNav: MenuProps["items"] = [
  {
    key: "1",
    label: <Link href={`/page/profile`}>Profile</Link>,
    icon: <UserOutlined />,
  },
  {
    key: "2",
    label: <Link href={"/"}>Logout</Link>,
    icon: <LogoutOutlined />,
  },
];

export default MenuNav;

export const MenuSider: MenuProps["items"] = [
  {
    key: `users-management`,
    icon: <DashboardOutlined />,
    label: `Users Management`,
    children: [
      {
        key: `users-management/users`,
        icon: <FileTextOutlined />,
        label: "Users",
      },
      {
        key: `users-management/rules`,
        icon: <FileTextOutlined />,
        label: "Rules",
      },
      {
        key: `users-management/module`,
        icon: <FileTextOutlined />,
        label: "Module",
      },
    ],
  },
  {
    key: `car-management`,
    icon: <CarOutlined />,
    label: `Car Management`,
    children: [
      {
        key: `car-management`,
        icon: <FileTextOutlined />,
        label: "Car Management",
      },
    ],
  },
].map((item) => {
  if (!item.children) {
    return {
      ...item,
      label: (
        <>
          <Link href={`/page/${item.key}`}>{item.label}</Link>
        </>
      ),
    };
  }
  return {
    ...item,
    children: item.children.map((itemChild) => ({
      ...itemChild,
      label: (
        <>
          <Link href={`/page/${itemChild.key}`}>{itemChild.label}</Link>
        </>
      ),
    })),
  };
});
