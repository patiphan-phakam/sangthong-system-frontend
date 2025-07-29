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
  wallboard: "wallboard",
  dashboard: "dashboard",
  admin: "admin",
  userManagment: "um",
  userManagmentUser: "um-u",
  userManagmentRole: "um-r",
  userManagmentModule: "um-m",
  product: "pd",
  productDetail: "pd-d",
  productType: "pd-t",
  productBarcode: "pd-bc",
  customer: "ct",
  customerDetail: "ct-d",
  car: "ca",
  carDashboard: "ca-db",
  carDetail: "ca-d",
  carActive: "ca-a",
  carActiveLog: "ca-a-l",
  driver: "dv",
  driverTranspots: "dv-t",
  transportDashboard: "tsl-d",
  transportReport: "tsl-r",
  driverCalendar: "dv-c",
  transportationLine: "tsl",
  frame: "fr",
  frameCreate: "fr-c",
  frameList: "fr-l",
  orderList: "or-l",
  bill: "b",
  billMobile: "b-m",
  report: "rp",
  reportBillWithdraw: "rp-wd",
  reportBillCheck: "rp-c",
  reportBillPack: "rp-p",
  reportBillSummary: "rp-smr",
  reportBillSummaryBydate: "rp-smr-db",
  reportBillDetail: "rp-bd",
};

export const MenuSider = [
  {
    key: `dashboard`,
    icon: <ContainerOutlined />,
    label: `Dashbaord`,
    roles: [groupRolesConfig.dashboard, groupRolesConfig.admin],
  },
  {
    key: `wallboard`,
    icon: <ContainerOutlined />,
    label: `Wallboard`,
    roles: [groupRolesConfig.wallboard, groupRolesConfig.admin],
  },
  {
    key: `transport-dashboard`,
    icon: <CarOutlined />,
    label: "Transport Dashboard",
    roles: [groupRolesConfig.transportDashboard, groupRolesConfig.admin],
  },
  {
    key: `products`,
    icon: <DashboardOutlined />,
    label: `Product`,
    roles: [groupRolesConfig.admin, groupRolesConfig.product],
    children: [
      {
        key: `products/product`,
        icon: <FileTextOutlined />,
        label: "Product",
        roles: [groupRolesConfig.admin, groupRolesConfig.productDetail],
      },
      {
        key: `products/product-type`,
        icon: <ControlOutlined />,
        label: "Product Type",
        roles: [groupRolesConfig.admin, groupRolesConfig.productType],
      },
      {
        key: `products/product-barcode`,
        icon: <ControlOutlined />,
        label: "Product Barcode",
        roles: [groupRolesConfig.admin, groupRolesConfig.productBarcode],
      },
      {
        key: `products/product-shelf`,
        icon: <ControlOutlined />,
        label: "Product Shelf",
        roles: [groupRolesConfig.admin, groupRolesConfig.productBarcode],
      },
      {
        key: `products/product-unit`,
        icon: <ControlOutlined />,
        label: "Product Unit",
        roles: [groupRolesConfig.admin, groupRolesConfig.productBarcode],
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
        roles: [groupRolesConfig.userManagmentRole, groupRolesConfig.admin],
      },
      {
        key: `users-management/module`,
        icon: <ControlOutlined />,
        label: "Module",
        roles: [groupRolesConfig.userManagmentModule, groupRolesConfig.admin],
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
        roles: [groupRolesConfig.customerDetail, groupRolesConfig.admin],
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
        key: `car-management/car-dashboard`,
        icon: <FileTextOutlined />,
        label: "Car Dashboard",
        roles: [groupRolesConfig.carDashboard, groupRolesConfig.admin],
      },
      {
        key: `car-management/cars`,
        icon: <CarOutlined />,
        label: "Cars",
        roles: [groupRolesConfig.carDetail, groupRolesConfig.admin],
      },
      {
        key: `car-management/cars-activity`,
        icon: <CarOutlined />,
        label: "Cars Activity",
        roles: [groupRolesConfig.carActive, groupRolesConfig.admin],
      },
      {
        key: `car-management/cars-activity-log`,
        icon: <CarOutlined />,
        label: "Cars Activity log",
        roles: [groupRolesConfig.carActiveLog, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `driver`,
    icon: <TruckOutlined />,
    label: `Driver`,
    roles: [groupRolesConfig.driver, groupRolesConfig.admin],
    children: [
      {
        key: `driver/transpots`,
        icon: <CarOutlined />,
        label: "Transpots",
        roles: [groupRolesConfig.transportReport, groupRolesConfig.admin],
      },
      {
        key: `driver/calendar`,
        icon: <CarOutlined />,
        label: "Calendar",
        roles: [groupRolesConfig.driverTranspots, groupRolesConfig.admin],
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
        roles: [groupRolesConfig.frameCreate, groupRolesConfig.admin],
      },
      {
        key: `frame/list`,
        icon: <FileTextOutlined />,
        label: "List Create",
        roles: [groupRolesConfig.frameList, groupRolesConfig.admin],
      },
      {
        key: `frame/check`,
        icon: <FileTextOutlined />,
        label: "List Check",
        roles: [groupRolesConfig.frameList, groupRolesConfig.admin],
      },
      {
        key: `frame/read-check-new`,
        icon: <FileTextOutlined />,
        label: "Read Check",
        roles: [groupRolesConfig.frameList, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `order-list`,
    icon: <FileSyncOutlined />,
    label: `Oders List`,
    roles: [groupRolesConfig.orderList, groupRolesConfig.admin],
  },
  // {
  //   key: `bill`,
  //   icon: <ContainerOutlined />,
  //   label: `Bill`,
  //   roles: [groupRolesConfig.bill, groupRolesConfig.admin],
  // },
  {
    key: `bill-mobile`,
    icon: <ContainerOutlined />,
    label: `Bill Mobile`,
    roles: [groupRolesConfig.billMobile, groupRolesConfig.admin],
  },
  {
    key: `report`,
    icon: <FileTextOutlined />,
    label: "Report",
    roles: [groupRolesConfig.report, groupRolesConfig.admin],
    children: [
      {
        key: `report/bill`,
        icon: <FileTextOutlined />,
        label: "Bill Detail",
        roles: [groupRolesConfig.reportBillDetail, groupRolesConfig.admin],
      },
      {
        key: `report/bill-summary-by-date`,
        icon: <FileTextOutlined />,
        label: "Bill Summary By Date",
        roles: [
          groupRolesConfig.reportBillSummaryBydate,
          groupRolesConfig.admin,
        ],
      },
      {
        key: `report/bill-summary`,
        icon: <FileTextOutlined />,
        label: "Bill Summary",
        roles: [groupRolesConfig.reportBillSummary, groupRolesConfig.admin],
      },
      {
        key: `report/transports-detail`,
        icon: <CarOutlined />,
        label: "Transports Detail",
        roles: [groupRolesConfig.transportDashboard, groupRolesConfig.admin],
      },
      // {
      //   key: `report/bill/check`,
      //   icon: <FileTextOutlined />,
      //   label: "Check",
      //   roles: [groupRolesConfig.reportBillCheck, groupRolesConfig.admin],
      // },
      // {
      //   key: `report/bill/pack`,
      //   icon: <FileTextOutlined />,
      //   label: "Pack",
      //   roles: [groupRolesConfig.reportBillPack, groupRolesConfig.admin],
      // },
    ],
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
    if (user.module) {
      return item.roles.some((role: any) => user.module?.includes(role));
    }
  });
};

function replaceSpecialCharactersWithSpace(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, " ");
}

export const itemBreadcrumbMenu = (pathname: string) => {
  const currentPath = pathname.split("/")[2] ?? pathname.split("/")[1];
  return MenuSider?.filter((menu: any) => menu.key === currentPath).map(
    (item: any) => {
      if (item.children && item.children.length > 1) {
        const currentPath = pathname.split("/")[3];

        const childPath = item?.children.find(
          (x: any) =>
            x.label.toLowerCase() ===
            replaceSpecialCharactersWithSpace(currentPath.toLocaleLowerCase())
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
