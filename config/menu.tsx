import {
  CarOutlined,
  ContainerOutlined,
  ControlOutlined,
  DashboardOutlined,
  FileSyncOutlined,
  FileTextOutlined,
  LogoutOutlined,
  TeamOutlined,
  TruckOutlined,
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

export interface IMenuChild {
  key: string;
  icon: React.ReactElement;
  label: string;
  roles: string[];
}

export interface IMenu {
  key: string;
  icon: React.ReactElement;
  label: string;
  roles: string[];
  children?: IMenuChild[];
}

export const groupRolesConfig = {
  admin: "admin",
  userManagment: "um",
  userManagmentUser: "um-u",
  userManagmentRole: "um-r",
  userManagmentModule: "um-m",
  product: "pd",
  customer: "c",
  bill: "b",
  transportationLine: "tl",
  orderList: "ol",
  car: "car",
  frame: "frame",
  driver: "driver",
};

export const MenuSider = [
  {
    key: `product`,
    icon: <DashboardOutlined />,
    label: `Product`,
    roles: [groupRolesConfig.admin, groupRolesConfig.product],
    children: [
      {
        key: `products/product`,
        icon: <FileTextOutlined />,
        label: "Product",
        roles: [groupRolesConfig.admin, groupRolesConfig.product],
      },
      {
        key: `products/product-type`,
        icon: <ControlOutlined />,
        label: "Product Type",
        roles: [groupRolesConfig.admin, groupRolesConfig.product],
      },
    ],
  },
  {
    key: `users-management`,
    icon: <TeamOutlined />,
    label: `Users Management`,
    roles: [groupRolesConfig.userManagment, groupRolesConfig.admin],
    children: [
      {
        key: `users-management/users`,
        icon: <UserOutlined />,
        label: "Users",
        roles: [groupRolesConfig.userManagmentUser, groupRolesConfig.admin],
      },
      {
        key: `users-management/rules`,
        icon: <FileTextOutlined />,
        label: "Rules",
        roles: [groupRolesConfig.userManagmentUser, groupRolesConfig.admin],
      },
      {
        key: `users-management/module`,
        icon: <ControlOutlined />,
        label: "Module",
        roles: [groupRolesConfig.userManagment, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `customers-management`,
    icon: <DashboardOutlined />,
    label: `Customers Management`,
    roles: [groupRolesConfig.customer, groupRolesConfig.admin],
    children: [
      {
        key: `customers-management/customers`,
        icon: <FileTextOutlined />,
        label: "Customers",
        roles: [groupRolesConfig.customer, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `car-management`,
    icon: <CarOutlined />,
    label: `Car Management`,
    roles: [groupRolesConfig.car, groupRolesConfig.admin],
    children: [
      {
        key: `car-management/cars`,
        icon: <FileTextOutlined />,
        label: "Cars",
        roles: [groupRolesConfig.car, groupRolesConfig.admin],
      },
      {
        key: `car-management/cars-activity`,
        icon: <FileTextOutlined />,
        label: "Cars-Activity",
        roles: [groupRolesConfig.car, groupRolesConfig.admin],
      },
      {
        key: `car-management/cars-activity-log`,
        icon: <FileTextOutlined />,
        label: "Cars-Activity-log",
        roles: [groupRolesConfig.car, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `driver`,
    icon: <TruckOutlined />,
    label: `driver`,
    roles: [groupRolesConfig.driver, groupRolesConfig.admin],
    children: [
      {
        key: `driver/transpots`,
        icon: <CarOutlined />,
        label: "Transpots",
        roles: [groupRolesConfig.driver, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `transportation-line`,
    icon: <TruckOutlined />,
    label: `Transportation Line`,
    roles: [groupRolesConfig.transportationLine, groupRolesConfig.admin],
  },
  {
    key: `frame`,
    icon: <FileTextOutlined />,
    label: "ขึ้นโครง",
    roles: [groupRolesConfig.frame, groupRolesConfig.admin],
    children: [
      {
        key: `frame/create`,
        icon: <FileTextOutlined />,
        label: "Create",
        roles: [groupRolesConfig.frame, groupRolesConfig.admin],
      },
      {
        key: `frame/description`,
        icon: <FileTextOutlined />,
        label: "Description",
        roles: [groupRolesConfig.frame, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `order-list`,
    icon: <FileSyncOutlined />,
    label: `Oders List`,
    roles: [groupRolesConfig.orderList, groupRolesConfig.admin],
  },
  {
    key: `bill`,
    icon: <ContainerOutlined />,
    label: `Bill`,
    roles: [groupRolesConfig.bill, groupRolesConfig.admin],
  },
  {
    key: `bill-mobile`,
    icon: <ContainerOutlined />,
    label: `Bill Mobile`,
    roles: [groupRolesConfig.bill, groupRolesConfig.admin],
  },
];

export const menuSider = (user: any) => {
  const mapMenu = MenuSider.map((item: any) => {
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
      children: item.children.map((itemChild: IMenuChild) => ({
        ...itemChild,
        label: (
          <>
            <Link href={`/page/${itemChild.key}`}>{itemChild.label}</Link>
          </>
        ),
      })),
    };
  });

  if (user.groupRoles?.includes(groupRolesConfig.admin)) {
    return mapMenu;
  }

  return mapMenu.filter((item) => {
    if (item.roles) {
      return item.roles.some((role: any) => user.module?.includes(role));
    }
  });
};

export const itemBreadcrumbMenu = (pathname: string) => {
  const currentPath = pathname.split("/")[2] ?? pathname.split("/")[1];
  return MenuSider?.filter((menu: any) => menu.key === currentPath).map(
    (item: any) => {
      if (item.children && item.children.length > 1) {
        const currentPath = pathname.split("/")[3];
        const childPath = item?.children.find(
          (x: any) => x.label.toLowerCase() === currentPath.toLocaleLowerCase()
        );
        return [
          { title: <Link href={"/page"}>Home</Link> },
          { title: item.label },
          { title: childPath?.label },
        ];
      }
      return [
        { title: <Link href={"/page"}>Home</Link> },
        { title: item.label },
      ];
    }
  )[0];
};
