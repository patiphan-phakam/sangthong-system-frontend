import { tr } from "@/app/lib/pif/i18n";
import {
  AppstoreOutlined,
  GiftOutlined,
  HistoryOutlined,
  SafetyOutlined,
  LineChartOutlined,
  SettingOutlined,
  AlertOutlined,
  AuditOutlined,
  BarcodeOutlined,
  CarOutlined,
  DatabaseOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  InboxOutlined,
  RollbackOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  TagsOutlined,
  ContainerOutlined,
  ControlOutlined,
  DashboardOutlined,
  FileSyncOutlined,
  FileTextOutlined,
  LogoutOutlined,
  TeamOutlined,
  TruckOutlined,
  UserOutlined,
  IdcardOutlined,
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
  // จัดซื้อ / คลัง / การเงิน (service purchasing / inventory / finance) — ต้องเพิ่ม module เหล่านี้ใน core ก่อนให้ผู้ใช้ที่ไม่ใช่ admin เห็นเมนู
  purchasing: "pc",
  purchasingOverview: "pc-ov",
  purchasingReorder: "pc-ro",
  purchasingDeal: "pc-dl",
  purchasingSupplier: "pc-s",
  purchasingPo: "pc-po",
  purchasingApproval: "pc-ap",
  purchasingReceipt: "pc-rc",
  purchasingSales: "pc-sr",
  purchasingPromo: "pc-pm",
  purchasingAudit: "pc-au",
  purchasingSetting: "pc-st",
  returns: "rt",
  returnsOverview: "rt-ov",
  returnsDriver: "rt-dr",
  returnsInspect: "rt-in",
  returnsSupplier: "rt-sr",
  returnsCredit: "rt-cn",
  returnsSearch: "rt-cs",
  inventory: "iv",
  inventoryStock: "iv-s",
  inventoryBarcode: "iv-b",
  inventoryLocation: "iv-l",
  // ระบบรถ (service fleet)
  fleet: "fl",
  fleetVehicle: "fl-v",
  fleetRepair: "fl-r",
  fleetDriver: "fl-d",
  fleetReport: "fl-rp",
  fleetSetting: "fl-st",
  finance: "fn",
  financePayable: "fn-p",
  financeCredit: "fn-c",
  financeBudget: "fn-b",
  // ข้อมูลหลัก (service master-data) — สินค้า หน่วย บาร์โค้ด ราคา
  master: "md",
  masterProduct: "md-p",
  masterSpecialPrice: "md-sp",
  masterPriceAlert: "md-al",
  masterCustomer: "md-c",
  masterSupplier: "md-s",
  masterReference: "md-r",
  masterPins: "md-pin",
  masterAudit: "md-log",
  // ขายหน้าร้าน (service sales)
  pos: "pos",
  posSell: "pos-sell",
  posSales: "pos-bill",
  posSettings: "pos-set",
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
    label: tr("ขึ้นโครง"),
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
    key: `purchasing`,
    icon: <ShoppingCartOutlined />,
    label: tr("จัดซื้อ"),
    roles: [groupRolesConfig.purchasing, groupRolesConfig.admin],
    children: [
      { key: `purchasing/overview`, icon: <DashboardOutlined />, label: tr("ภาพรวม"), roles: [groupRolesConfig.purchasingOverview, groupRolesConfig.admin] },
      { key: `purchasing/reorder`, icon: <AlertOutlined />, label: tr("ถึงจุดสั่งซื้อ"), roles: [groupRolesConfig.purchasingReorder, groupRolesConfig.admin] },
      { key: `purchasing/pos`, icon: <FileTextOutlined />, label: tr("ใบสั่งซื้อ (PO)"), roles: [groupRolesConfig.purchasingPo, groupRolesConfig.admin] },
      { key: `purchasing/deals`, icon: <TagsOutlined />, label: tr("ดีลและเงื่อนไข"), roles: [groupRolesConfig.purchasingDeal, groupRolesConfig.admin] },
      { key: `purchasing/receiving`, icon: <InboxOutlined />, label: tr("รอรับสินค้า"), roles: [groupRolesConfig.purchasingReceipt, groupRolesConfig.admin] },
      { key: `purchasing/approvals`, icon: <AuditOutlined />, label: tr("อนุมัติรับไม่ตรง"), roles: [groupRolesConfig.purchasingApproval, groupRolesConfig.admin] },
      { key: `purchasing/receipts`, icon: <InboxOutlined />, label: tr("ประวัติรับ / ตีกลับ"), roles: [groupRolesConfig.purchasingReceipt, groupRolesConfig.admin] },
      { key: `purchasing/suppliers`, icon: <ShopOutlined />, label: tr("ผู้ขาย"), roles: [groupRolesConfig.purchasingSupplier, groupRolesConfig.admin] },
      { key: `purchasing/sales`, icon: <LineChartOutlined />, label: tr("รายงานยอดขาย"), roles: [groupRolesConfig.purchasingSales, groupRolesConfig.admin] },
      { key: `purchasing/promotions`, icon: <GiftOutlined />, label: tr("โปรโมชั่นของแถม"), roles: [groupRolesConfig.purchasingPromo, groupRolesConfig.admin] },
      { key: `purchasing/promo-claims`, icon: <GiftOutlined />, label: tr("ของแถมที่แจก / ใบเบิกคืน"), roles: [groupRolesConfig.purchasingPromo, groupRolesConfig.admin] },
      { key: `purchasing/audit`, icon: <HistoryOutlined />, label: tr("ประวัติการทำงาน"), roles: [groupRolesConfig.purchasingAudit, groupRolesConfig.admin] },
      { key: `purchasing/settings`, icon: <SettingOutlined />, label: tr("ตั้งค่าจัดซื้อ"), roles: [groupRolesConfig.purchasingSetting, groupRolesConfig.admin] },
      { key: `purchasing/permissions`, icon: <SafetyOutlined />, label: tr("ตั้งค่าสิทธิ์"), roles: [groupRolesConfig.purchasingSetting, groupRolesConfig.admin] },
    ],
  },
  {
    key: `returns`,
    icon: <RollbackOutlined />,
    label: tr("คืนสินค้า"),
    roles: [groupRolesConfig.returns, groupRolesConfig.admin],
    children: [
      { key: `returns/overview`, icon: <DashboardOutlined />, label: tr("ภาพรวม"), roles: [groupRolesConfig.returnsOverview, groupRolesConfig.admin] },
      { key: `returns/driver`, icon: <CarOutlined />, label: tr("คนขับ: รับ/ส่งคืน"), roles: [groupRolesConfig.returnsDriver, groupRolesConfig.admin] },
      { key: `returns/inspect`, icon: <AuditOutlined />, label: tr("รับเข้าและตรวจ"), roles: [groupRolesConfig.returnsInspect, groupRolesConfig.admin] },
      { key: `returns/supplier`, icon: <ShopOutlined />, label: tr("ส่งคืนบริษัท"), roles: [groupRolesConfig.returnsSupplier, groupRolesConfig.admin] },
      { key: `returns/credits`, icon: <DollarOutlined />, label: tr("CN ลูกค้า"), roles: [groupRolesConfig.returnsCredit, groupRolesConfig.admin] },
      { key: `returns/search`, icon: <FileTextOutlined />, label: tr("ค้นหาเรื่องคืน"), roles: [groupRolesConfig.returnsSearch, groupRolesConfig.admin] },
    ],
  },
  {
    key: `inventory`,
    icon: <DatabaseOutlined />,
    label: tr("คลังสินค้า"),
    roles: [groupRolesConfig.inventory, groupRolesConfig.admin],
    children: [
      { key: `inventory/stock`, icon: <DatabaseOutlined />, label: tr("สต๊อก"), roles: [groupRolesConfig.inventoryStock, groupRolesConfig.admin] },
      { key: `inventory/barcodes`, icon: <BarcodeOutlined />, label: tr("บาร์โค้ด"), roles: [groupRolesConfig.inventoryBarcode, groupRolesConfig.admin] },
      { key: `inventory/locations`, icon: <EnvironmentOutlined />, label: tr("จุดวาง"), roles: [groupRolesConfig.inventoryLocation, groupRolesConfig.admin] },
    ],
  },
  {
    key: `pos-menu`, // กลุ่มเมนู (ห้ามซ้ำกับ key ของหน้า /page/pos)
    icon: <ShoppingCartOutlined />,
    label: tr("ขายหน้าร้าน"),
    roles: [groupRolesConfig.pos, groupRolesConfig.admin],
    children: [
      { key: `pos`, icon: <ShoppingCartOutlined />, label: tr("หน้าขาย (POS)"), roles: [groupRolesConfig.posSell, groupRolesConfig.admin] },
      { key: `pos/sales`, icon: <FileTextOutlined />, label: tr("บิลขาย / กะ"), roles: [groupRolesConfig.posSales, groupRolesConfig.admin] },
      { key: `pos/reports`, icon: <FileTextOutlined />, label: tr("รายงานขายหน้าร้าน"), roles: [groupRolesConfig.posSales, groupRolesConfig.admin] },
      { key: `pos/controlled`, icon: <SafetyOutlined />, label: tr("บัญชียาควบคุม"), roles: [groupRolesConfig.posSales, groupRolesConfig.admin] },
      { key: `pos/settings`, icon: <ControlOutlined />, label: tr("ตั้งค่าหน้าร้าน"), roles: [groupRolesConfig.posSettings, groupRolesConfig.admin] },
    ],
  },
  {
    key: `master`,
    icon: <AppstoreOutlined />,
    label: tr("ข้อมูลหลัก"),
    roles: [groupRolesConfig.master, groupRolesConfig.admin],
    children: [
      { key: `cards`, icon: <IdcardOutlined />, label: tr("Card Data (ข้อมูลไขว้)"), roles: [groupRolesConfig.master, groupRolesConfig.admin] },
      { key: `master/products`, icon: <BarcodeOutlined />, label: tr("สินค้า หน่วย ราคา"), roles: [groupRolesConfig.masterProduct, groupRolesConfig.admin] },
      { key: `master/special-prices`, icon: <TagsOutlined />, label: tr("ราคาพิเศษลูกค้า"), roles: [groupRolesConfig.masterSpecialPrice, groupRolesConfig.admin] },
      { key: `master/price-alerts`, icon: <AlertOutlined />, label: tr("แจ้งเตือนราคา"), roles: [groupRolesConfig.masterPriceAlert, groupRolesConfig.admin] },
      { key: `master/customers`, icon: <TeamOutlined />, label: tr("ลูกค้า"), roles: [groupRolesConfig.masterCustomer, groupRolesConfig.admin] },
      { key: `master/suppliers`, icon: <ShopOutlined />, label: tr("ผู้ขาย"), roles: [groupRolesConfig.masterSupplier, groupRolesConfig.admin] },
      { key: `master/reference`, icon: <ControlOutlined />, label: tr("ข้อมูลอ้างอิง / หมวด"), roles: [groupRolesConfig.masterReference, groupRolesConfig.admin] },
      { key: `master/customer-pins`, icon: <EnvironmentOutlined />, label: tr("ปักหมุดลูกค้า"), roles: [groupRolesConfig.masterPins, groupRolesConfig.admin] },
      { key: `master/audit`, icon: <HistoryOutlined />, label: tr("ประวัติการทำงาน"), roles: [groupRolesConfig.masterAudit, groupRolesConfig.admin] },
    ],
  },
  {
    key: `finance`,
    icon: <DollarOutlined />,
    label: tr("การเงิน"),
    roles: [groupRolesConfig.finance, groupRolesConfig.admin],
    children: [
      { key: `finance/payables`, icon: <DollarOutlined />, label: tr("เจ้าหนี้ / จ่ายเงิน"), roles: [groupRolesConfig.financePayable, groupRolesConfig.admin] },
      { key: `finance/billing-notes`, icon: <FileTextOutlined />, label: tr("ใบวางบิลผู้ขาย"), roles: [groupRolesConfig.financePayable, groupRolesConfig.admin] },
      { key: `finance/credits`, icon: <FileTextOutlined />, label: tr("CN บริษัท"), roles: [groupRolesConfig.financeCredit, groupRolesConfig.admin] },
      { key: `finance/reports`, icon: <ControlOutlined />, label: tr("รายงานเจ้าหนี้"), roles: [groupRolesConfig.financePayable, groupRolesConfig.admin] },
      { key: `finance/budgets`, icon: <ControlOutlined />, label: tr("งบเงินสด"), roles: [groupRolesConfig.financeBudget, groupRolesConfig.admin] },
    ],
  },
  {
    key: `fleet`,
    icon: <CarOutlined />,
    label: tr("ระบบรถ"),
    roles: [groupRolesConfig.fleet, groupRolesConfig.admin],
    children: [
      { key: `fleet/overview`, icon: <AlertOutlined />, label: tr("ภาพรวม / แจ้งเตือน"), roles: [groupRolesConfig.fleet, groupRolesConfig.admin] },
      { key: `fleet/vehicles`, icon: <CarOutlined />, label: tr("รถทั้งหมด"), roles: [groupRolesConfig.fleetVehicle, groupRolesConfig.admin] },
      { key: `fleet/repairs`, icon: <ControlOutlined />, label: tr("แจ้งซ่อม / ใบซ่อม"), roles: [groupRolesConfig.fleetRepair, groupRolesConfig.admin] },
      { key: `fleet/drivers`, icon: <TeamOutlined />, label: tr("คนขับ / ใบขับขี่"), roles: [groupRolesConfig.fleetDriver, groupRolesConfig.admin] },
      { key: `fleet/reports`, icon: <FileTextOutlined />, label: tr("รายงานรถ"), roles: [groupRolesConfig.fleetReport, groupRolesConfig.admin] },
      { key: `fleet/settings`, icon: <ControlOutlined />, label: tr("ตั้งค่าระบบรถ"), roles: [groupRolesConfig.fleetSetting, groupRolesConfig.admin] },
    ],
  },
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

  // กลุ่มจัดซื้อ/คลัง/การเงิน กรองเมนูย่อยตาม module ด้วย (เมนูเดิมของระบบคงพฤติกรรมเดิม)
  const filterChildren = ["purchasing", "inventory", "finance", "returns", "fleet"];
  return mapMenu
    .filter((item) => {
      if (user.module) {
        return item.roles.some((role: any) => user.module?.includes(role));
      }
    })
    .map((item: any) =>
      filterChildren.includes(item.key) && item.children
        ? {
            ...item,
            children: item.children.filter((c: IMenuChild) =>
              c.roles.some((role) => user.module?.includes(role))
            ),
          }
        : item
    );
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
        const childKey = pathname.split("/").slice(2, 4).join("/");
        const childPath = item?.children.find(
          (x: any) =>
            x.key === childKey ||
            x.label.toLowerCase() ===
              replaceSpecialCharactersWithSpace((currentPath ?? "").toLocaleLowerCase())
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
