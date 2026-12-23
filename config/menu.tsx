import { tr } from "@/app/lib/pif/i18n";
import {
  ApiOutlined,
  FieldTimeOutlined,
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
  WalletOutlined,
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
  NotificationOutlined,
  TruckOutlined,
  UserOutlined,
  IdcardOutlined,
  UserAddOutlined,
  CalendarOutlined,
  ExperimentOutlined,
  FileProtectOutlined,
} from "@ant-design/icons";
import { MenuProps } from "antd";
import { signOut } from "next-auth/react";
import Link from "next/link";
import React from "react";

// เมนูมุมขวาบน (ชื่อผู้ใช้) — เดิมมี "Profile" ชี้ /page/profile ซึ่งไม่มีหน้า (404) จึงเอาออก
const MenuNav: MenuProps["items"] = [
  {
    key: "logout",
    label: tr("ออกจากระบบ"),
    icon: <LogoutOutlined />,
    onClick: () => signOut(),
  },
];

export default MenuNav;

// เมนูที่ผู้ใช้ทุกคนที่ล็อกอินเห็น (เช่น ลงเวลาของตัวเอง) — สิทธิ์จริงตรวจที่ API
export const ANY_MODULE = "*";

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
  // HR (service hr) — "ลงเวลา" ทุกคนเห็น (ANY_MODULE) · หน้าอื่นใช้ module hr-* ใน core หรือ admin
  hr: "hr",
  hrAttendance: "hr-at",
  hrRequests: "hr-rq",
  hrSetting: "hr-st",
  hrBonus: "hr-bn",
  hrPay: "hr-py",
  hrTransport: "hr-tr",
  finance: "fn",
  financePayable: "fn-p",
  financeCredit: "fn-c",
  financeBudget: "fn-b",
  // ลูกหนี้ (service finance /ar) — ต้องเพิ่ม module ใน core ก่อนให้ผู้ใช้ที่ไม่ใช่ admin เห็นเมนู
  ar: "ar",
  arReceipt: "ar-r",
  arOpening: "ar-o",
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
    label: tr("แดชบอร์ดยอดขาย"),
    roles: [groupRolesConfig.dashboard, groupRolesConfig.admin],
  },
  {
    key: `wallboard`,
    icon: <ContainerOutlined />,
    label: tr("ผลงานทีม (จอใหญ่)"),
    roles: [groupRolesConfig.wallboard, groupRolesConfig.admin],
  },
  {
    key: `transport-dashboard`,
    icon: <CarOutlined />,
    label: tr("แดชบอร์ดขนส่ง"),
    roles: [groupRolesConfig.transportDashboard, groupRolesConfig.admin],
  },
  {
    key: `products`,
    icon: <DashboardOutlined />,
    // ตาราง core เดิม — ช่วงเปลี่ยนผ่านไป master-data (ดู app/page/products/layout.tsx, VPACK-011)
    label: tr("สินค้า (ระบบเดิม)"),
    roles: [groupRolesConfig.admin, groupRolesConfig.product],
    children: [
      {
        key: `products/product`,
        icon: <FileTextOutlined />,
        label: tr("สินค้า"),
        roles: [groupRolesConfig.admin, groupRolesConfig.productDetail],
      },
      {
        key: `products/product-type`,
        icon: <ControlOutlined />,
        label: tr("ประเภทสินค้า"),
        roles: [groupRolesConfig.admin, groupRolesConfig.productType],
      },
      {
        key: `products/product-barcode`,
        icon: <ControlOutlined />,
        label: tr("บาร์โค้ดสินค้า"),
        roles: [groupRolesConfig.admin, groupRolesConfig.productBarcode],
      },
      {
        key: `products/product-shelf`,
        icon: <ControlOutlined />,
        label: tr("จุดวางขาย (ระบบเดิม)"),
        roles: [groupRolesConfig.admin, groupRolesConfig.productBarcode],
      },
      {
        key: `products/product-unit`,
        icon: <ControlOutlined />,
        label: tr("หน่วยสินค้า"),
        roles: [groupRolesConfig.admin, groupRolesConfig.productBarcode],
      },
    ],
  },
  {
    key: `users-management`,
    icon: <TeamOutlined />,
    label: tr("ผู้ใช้งานและสิทธิ์"),
    roles: [groupRolesConfig.userManagment, groupRolesConfig.admin],
    children: [
      {
        key: `users-management/users`,
        icon: <UserOutlined />,
        label: tr("ผู้ใช้งาน"),
        roles: [groupRolesConfig.userManagmentUser, groupRolesConfig.admin],
      },
      {
        key: `users-management/rules`,
        icon: <FileTextOutlined />,
        label: tr("บทบาท (Role)"),
        roles: [groupRolesConfig.userManagmentRole, groupRolesConfig.admin],
      },
      {
        key: `users-management/module`,
        icon: <ControlOutlined />,
        label: tr("โมดูล"),
        roles: [groupRolesConfig.userManagmentModule, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `customers-management`,
    icon: <DashboardOutlined />,
    label: tr("ลูกค้า (ระบบเดิม)"),
    roles: [groupRolesConfig.customer, groupRolesConfig.admin],
    children: [
      {
        key: `customers-management/customers`,
        icon: <FileTextOutlined />,
        label: tr("รายการลูกค้า"),
        roles: [groupRolesConfig.customerDetail, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `driver`,
    icon: <TruckOutlined />,
    label: tr("คนขับ"),
    roles: [groupRolesConfig.driver, groupRolesConfig.admin],
    children: [
      {
        key: `driver/transpots`,
        icon: <CarOutlined />,
        label: tr("สายขนส่งของคนขับ"),
        roles: [groupRolesConfig.transportReport, groupRolesConfig.admin],
      },
      {
        key: `driver/calendar`,
        icon: <CarOutlined />,
        label: tr("ปฏิทินขนส่ง"),
        roles: [groupRolesConfig.driverTranspots, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `transportation-line`,
    icon: <TruckOutlined />,
    label: tr("สายการขนส่ง"),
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
        label: tr("สร้างโครง"),
        roles: [groupRolesConfig.frameCreate, groupRolesConfig.admin],
      },
      {
        key: `frame/list`,
        icon: <FileTextOutlined />,
        label: tr("รายการโครง"),
        roles: [groupRolesConfig.frameList, groupRolesConfig.admin],
      },
      {
        key: `frame/check`,
        icon: <FileTextOutlined />,
        label: tr("โครงที่ยืนยันแล้ว"),
        roles: [groupRolesConfig.frameList, groupRolesConfig.admin],
      },
      {
        key: `frame/read-check-new`,
        icon: <FileTextOutlined />,
        label: tr("อ่านโครง"),
        roles: [groupRolesConfig.frameList, groupRolesConfig.admin],
      },
    ],
  },
  {
    key: `order-list`,
    icon: <FileSyncOutlined />,
    label: tr("รายการออเดอร์"),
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
      { key: `partner/accounts`, icon: <TeamOutlined />, label: tr("บัญชีผู้แทน (ระบบผู้แทน)"), roles: [groupRolesConfig.purchasingSupplier, groupRolesConfig.admin] },
      { key: `partner/appointments`, icon: <CalendarOutlined />, label: tr("ตารางนัดผู้แทน"), roles: [groupRolesConfig.purchasingSupplier, groupRolesConfig.admin] },
      { key: `partner/product-proposals`, icon: <ExperimentOutlined />, label: tr("สินค้าใหม่จากผู้แทน"), roles: [groupRolesConfig.purchasingSupplier, groupRolesConfig.admin] },
      { key: `partner/documents`, icon: <FileProtectOutlined />, label: tr("เอกสาร / สัญญาผู้แทน"), roles: [groupRolesConfig.purchasingSupplier, groupRolesConfig.admin] },
      { key: `partner/announcements`, icon: <NotificationOutlined />, label: tr("ประกาศถึงผู้แทน"), roles: [groupRolesConfig.purchasingSupplier, groupRolesConfig.admin] },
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
      { key: `master/shelves`, icon: <AppstoreOutlined />, label: tr("จุดวางขายหน้าร้าน"), roles: [groupRolesConfig.masterProduct, groupRolesConfig.admin] },
      { key: `master/feeds`, icon: <ApiOutlined />, label: tr("ช่องส่งข้อมูลสินค้า (MemberSoft/ecommerce)"), roles: [groupRolesConfig.masterProduct, groupRolesConfig.admin] },
      { key: `master/special-prices`, icon: <TagsOutlined />, label: tr("ราคาพิเศษลูกค้า"), roles: [groupRolesConfig.masterSpecialPrice, groupRolesConfig.admin] },
      { key: `master/price-alerts`, icon: <AlertOutlined />, label: tr("แจ้งเตือนราคา"), roles: [groupRolesConfig.masterPriceAlert, groupRolesConfig.admin] },
      { key: `master/customers`, icon: <TeamOutlined />, label: tr("ลูกค้า"), roles: [groupRolesConfig.masterCustomer, groupRolesConfig.admin] },
      { key: `master/customer-requests`, icon: <UserAddOutlined />, label: tr("ลูกค้ารออนุมัติ (ecommerce)"), roles: [groupRolesConfig.masterCustomer, groupRolesConfig.admin] },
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
    // แทนเมนู Car Management เดิม (2026-12-15) — ผู้ที่มีสิทธิ์เมนูรถเดิม (ca*) เห็นเมนูนี้ด้วยจนกว่าจะเพิ่ม module fl* ใน core
    key: `fleet`,
    icon: <CarOutlined />,
    label: tr("ระบบรถ"),
    roles: [groupRolesConfig.fleet, groupRolesConfig.car, groupRolesConfig.admin],
    children: [
      { key: `fleet/overview`, icon: <AlertOutlined />, label: tr("ภาพรวม / แจ้งเตือน"), roles: [groupRolesConfig.fleet, groupRolesConfig.carDashboard, groupRolesConfig.admin] },
      { key: `fleet/vehicles`, icon: <CarOutlined />, label: tr("รถทั้งหมด"), roles: [groupRolesConfig.fleetVehicle, groupRolesConfig.carDetail, groupRolesConfig.admin] },
      { key: `fleet/repairs`, icon: <ControlOutlined />, label: tr("แจ้งซ่อม / ใบซ่อม"), roles: [groupRolesConfig.fleetRepair, groupRolesConfig.carDetail, groupRolesConfig.carActiveLog, groupRolesConfig.admin] },
      { key: `fleet/drivers`, icon: <TeamOutlined />, label: tr("คนขับ / ใบขับขี่"), roles: [groupRolesConfig.fleetDriver, groupRolesConfig.carDetail, groupRolesConfig.admin] },
      { key: `fleet/reports`, icon: <FileTextOutlined />, label: tr("รายงานรถ"), roles: [groupRolesConfig.fleetReport, groupRolesConfig.carDashboard, groupRolesConfig.admin] },
      { key: `fleet/settings`, icon: <ControlOutlined />, label: tr("ตั้งค่าระบบรถ"), roles: [groupRolesConfig.fleetSetting, groupRolesConfig.carActive, groupRolesConfig.admin] },
    ],
  },
  {
    key: `ar`,
    icon: <WalletOutlined />,
    label: tr("ลูกหนี้"),
    // ผู้ที่มี module การเงิน (fn) เห็นด้วย — API ตรวจสิทธิ์ลูกหนี้ (ar.*) เองทุกครั้ง
    roles: [groupRolesConfig.ar, groupRolesConfig.arReceipt, groupRolesConfig.arOpening, groupRolesConfig.finance, groupRolesConfig.admin],
    children: [
      { key: `ar/customers`, icon: <TeamOutlined />, label: tr("ลูกหนี้ต่อร้าน / รับเงิน"), roles: [groupRolesConfig.ar, groupRolesConfig.finance, groupRolesConfig.admin] },
      { key: `ar/receipts`, icon: <DollarOutlined />, label: tr("รับเงิน / ยืนยันเงินเข้า"), roles: [groupRolesConfig.ar, groupRolesConfig.arReceipt, groupRolesConfig.finance, groupRolesConfig.admin] },
      { key: `ar/aging`, icon: <FieldTimeOutlined />, label: tr("อายุหนี้"), roles: [groupRolesConfig.ar, groupRolesConfig.finance, groupRolesConfig.admin] },
      { key: `ar/outstanding`, icon: <FileTextOutlined />, label: tr("ลูกหนี้ค้างชำระ (รายบิล)"), roles: [groupRolesConfig.ar, groupRolesConfig.finance, groupRolesConfig.admin] },
      { key: `ar/credit-approvals`, icon: <SafetyOutlined />, label: tr("อนุมัติขายเชื่อ"), roles: [groupRolesConfig.ar, groupRolesConfig.finance, groupRolesConfig.admin] },
      { key: `ar/adjustments`, icon: <ControlOutlined />, label: tr("หักเครดิต / คืนเงิน / ปัดเศษ"), roles: [groupRolesConfig.ar, groupRolesConfig.finance, groupRolesConfig.admin] },
      { key: `ar/opening`, icon: <FileTextOutlined />, label: tr("ยอดยกมา (MemberSoft)"), roles: [groupRolesConfig.arOpening, groupRolesConfig.finance, groupRolesConfig.admin] },
    ],
  },
  {
    key: `hr`,
    icon: <FieldTimeOutlined />,
    label: tr("HR / ลงเวลา"),
    roles: [ANY_MODULE],
    children: [
      { key: `hr/punch`, icon: <FieldTimeOutlined />, label: tr("ลงเวลา (ของฉัน)"), roles: [ANY_MODULE] },
      { key: `hr/leave`, icon: <CalendarOutlined />, label: tr("ลา (ของฉัน)"), roles: [ANY_MODULE] },
      { key: `hr/payslip`, icon: <WalletOutlined />, label: tr("สลิปเงินเดือน / เบิก (ของฉัน)"), roles: [ANY_MODULE] },
      { key: `hr/leave-calendar`, icon: <CalendarOutlined />, label: tr("ปฏิทินการลา"), roles: [ANY_MODULE] },
      { key: `hr/my-transport`, icon: <CarOutlined />, label: tr("ตารางขนส่ง / กลับถึงร้าน (ของฉัน)"), roles: [ANY_MODULE] },
      { key: `hr/attendance`, icon: <TeamOutlined />, label: tr("การลงเวลาวันนี้ / ย้อนหลัง"), roles: [groupRolesConfig.hr, groupRolesConfig.hrAttendance, groupRolesConfig.admin] },
      { key: `hr/requests`, icon: <AuditOutlined />, label: tr("อนุมัติ / ใบลา / ใบเตือน"), roles: [groupRolesConfig.hr, groupRolesConfig.hrRequests, groupRolesConfig.admin] },
      { key: `hr/bonus`, icon: <GiftOutlined />, label: tr("โบนัสประจำปี"), roles: [groupRolesConfig.hr, groupRolesConfig.hrBonus, groupRolesConfig.admin] },
      { key: `hr/payroll`, icon: <DollarOutlined />, label: tr("เงินเดือน (รอบจ่าย)"), roles: [groupRolesConfig.hr, groupRolesConfig.hrPay, groupRolesConfig.admin] },
      { key: `hr/pay-profiles`, icon: <WalletOutlined />, label: tr("ข้อมูลเงินเดือน / บัญชี / เบี้ยขยัน"), roles: [groupRolesConfig.hr, groupRolesConfig.hrPay, groupRolesConfig.admin] },
      { key: `hr/advances`, icon: <DollarOutlined />, label: tr("เบิกล่วงหน้า / เงินกู้"), roles: [groupRolesConfig.hr, groupRolesConfig.hrPay, groupRolesConfig.admin] },
      { key: `hr/transport`, icon: <TruckOutlined />, label: tr("ตารางขนส่ง (จัดตาราง)"), roles: [groupRolesConfig.hr, groupRolesConfig.hrTransport, groupRolesConfig.admin] },
      { key: `hr/settings`, icon: <ControlOutlined />, label: tr("ตั้งค่า HR / พนักงาน"), roles: [groupRolesConfig.hr, groupRolesConfig.hrSetting, groupRolesConfig.admin] },
    ],
  },
  {
    key: `bill-mobile`,
    icon: <ContainerOutlined />,
    label: tr("บิล (มือถือ) เบิก/เช็ค/แพ็ก"),
    roles: [groupRolesConfig.billMobile, groupRolesConfig.admin],
  },
  {
    key: `report`,
    icon: <FileTextOutlined />,
    label: tr("รายงาน"),
    roles: [groupRolesConfig.report, groupRolesConfig.admin],
    children: [
      {
        key: `report/bill`,
        icon: <FileTextOutlined />,
        label: tr("รายละเอียดบิล"),
        roles: [groupRolesConfig.reportBillDetail, groupRolesConfig.admin],
      },
      {
        key: `report/bill-summary-by-date`,
        icon: <FileTextOutlined />,
        label: tr("สรุปบิลรายวัน"),
        roles: [
          groupRolesConfig.reportBillSummaryBydate,
          groupRolesConfig.admin,
        ],
      },
      {
        key: `report/bill-summary`,
        icon: <FileTextOutlined />,
        label: tr("สรุปบิล"),
        roles: [groupRolesConfig.reportBillSummary, groupRolesConfig.admin],
      },
      {
        key: `report/transports-detail`,
        icon: <CarOutlined />,
        label: tr("รายละเอียดการขนส่ง"),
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
  const filterChildren = ["purchasing", "inventory", "finance", "ar", "returns", "fleet", "hr"];
  const allowed = (roles: string[]) => roles.includes(ANY_MODULE) || roles.some((role) => user.module?.includes(role));
  return mapMenu
    .filter((item) => {
      if (user.module) {
        return allowed(item.roles);
      }
    })
    .map((item: any) =>
      filterChildren.includes(item.key) && item.children
        ? {
            ...item,
            children: item.children.filter((c: IMenuChild) => allowed(c.roles)),
          }
        : item
    );
};

// หาเมนูของหน้าปัจจุบัน: key ที่ยาวที่สุดที่ตรงกับ path (รวมหน้าลูก เช่น /page/master/products/123 → master/products)
// ใช้ทั้งไฮไลต์เมนู (selectedKeys) กางกลุ่ม (openKeys) และ breadcrumb
export const findMenuFor = (pathname: string): { item?: IMenuChild | IMenu; parent?: IMenu } => {
  const path = pathname.replace(/^\/page\/?/, "").replace(/\/$/, "");
  const hit = (key: string) => path === key || path.startsWith(`${key}/`);
  let best: { item?: IMenuChild | IMenu; parent?: IMenu } = {};
  const better = (key: string) => !best.item || key.length > best.item.key.length;
  for (const m of MenuSider as IMenu[]) {
    if (m.children) {
      for (const c of m.children) if (hit(c.key) && better(c.key)) best = { item: c, parent: m };
    } else if (hit(m.key) && better(m.key)) best = { item: m };
  }
  return best;
};

export const menuKeysFor = (pathname: string) => {
  const { item, parent } = findMenuFor(pathname);
  return { selected: item ? [item.key] : [], open: parent ? [parent.key] : [] };
};

export const itemBreadcrumbMenu = (pathname: string) => {
  const { item, parent } = findMenuFor(pathname);
  const home = { title: <Link href={"/page"}>{tr("หน้าแรก")}</Link> };
  if (!item) return [home];
  const here = { title: <Link href={`/page/${item.key}`}>{item.label}</Link> };
  return parent ? [home, { title: parent.label }, here] : [home, here];
};
