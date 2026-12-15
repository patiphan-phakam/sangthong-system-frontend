import { TablePaginationConfig } from "antd";

export type TFilterReport = {
  date: string | Date;
  storeId: string;
  storeName: string;
  withdrawName: string;
  checkName: string;
  packName: string;
  billId: string;
  startDate?: string;
  endDate?: string;
};

export type TDatasourceReport = {
  no?: number;
  id: number;
  billId: string;
  cusId: string;
  cusIdMembersoft: string;
  cusName: string;
  storeName: string;
  totalPrice: 391;
  remark: string;
  billStatus: string;
  billWithdrawStatus: string;
  billCheckStatus: string;
  billPackingStatus: string;
  paymentType: string;
  paymentPeriod: string;
  shippingAddress: string;
  numberCrates: string | null;
  createdAt: string;
  updatedAt: string;
  deliveryStatus: string;
  billDate: string;
  billCheck: TbillCheckReport[];
  billPack: TbillPackReport[];
  billWithdraw: TbillWithdrawReport[];
  billCheckUser: TbillCheckUserReport;
  billPackUser: TbillPackUserReport;
  billWithdrawUser: TbillWithdrawUser;
};

export type TbillCheckReport = {
  id: number;
  billPackId: string;
  billId: string;
  status: string;
  userId: string;
  completeAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TbillPackReport = {
  id: number;
  billCheckId: string;
  billId: string;
  status: string;
  userId: string;
  completeAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TbillWithdrawReport = {
  id: number;
  billWithdrawId: string;
  billId: string;
  status: string;
  userId: string;
  completeAt: string;
  createdAt: string;
  updatedAt: string;
};

export type TbillCheckUserReport = {
  userId: string;
  lastName: string;
  firstName: string;
  nickName: string;
  email: string | null;
};

export type TbillPackUserReport = {
  userId: string;
  lastName: string;
  firstName: string;
  nickName: string;
  email: string | null;
};

export type TbillWithdrawUser = {
  userId: string;
  lastName: string;
  firstName: string;
  nickName: string;
  email: string | null;
};

export type TmanagementDataReportBill = {
  pagination: TablePaginationConfig;
  params: {};
  loading: boolean;
  dataReportBill: TDatasourceReport[];
  dataReportBillCount: number;
};

export type TReportBillDetail = {
  id: number;
  billLogId: string;
  billId: string;
  storeName: string;
  userId: string;
  completeAt: null | string;
  createdAt: string;
  updatedAt: string;
  action: string;
  cusId: string;
  detail: string;
  username: string;
  nickName: string;
};

export type TbillPackImages = {
  billPackImages: TbillPackImage[];
  billCheckImages: TbillPackImage[];
};

export type TbillPackImage = {
  id: number;
  bpiId: string;
  billPackId: string;
  image: string;
  createdAt: string;
  updatedAt: string;
};

export type TReportBillApiDetail = {
  id: number;
  billLogId: string;
  billId: string;
  storeName: string;
  userId: string;
  completeAt: null;
  createdAt: string;
  updatedAt: string;
  action: string;
  cusId: string;
  detail: string;
  username: string;
};
