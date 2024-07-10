import {
  CarOutlined,
  ControlOutlined,
  DashboardOutlined,
  FileTextOutlined,
  LogoutOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { MenuProps } from "antd";
import { signOut } from "next-auth/react";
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
    label: (
      <Link href={"#"} onClick={() => signOut()}>
        Logout
      </Link>
    ),
    icon: <LogoutOutlined />,
  },
];

export default MenuNav;

export const MenuSider: MenuProps["items"] = [
  {
    key: `users-management`,
    icon: <TeamOutlined />,
    label: `Users Management`,
    children: [
      {
        key: `users-management/users`,
        icon: <UserOutlined />,
        label: "Users",
      },
      {
        key: `users-management/rules`,
        icon: <FileTextOutlined />,
        label: "Rules",
      },
      {
        key: `users-management/module`,
        icon: <ControlOutlined />,
        label: "Module",
      },
    ],
  },
  {
    key: `customers-management`,
    icon: <DashboardOutlined />,
    label: `Customers Management`,
    children: [
      {
        key: `customers-management/customers`,
        icon: <FileTextOutlined />,
        label: "Customers",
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
  {
    key: `order`,
    icon: <CarOutlined />,
    label: `Oders List`,
    children: [
      {
        key: `order-list`,
        icon: <FileTextOutlined />,
        label: "Oders List",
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
