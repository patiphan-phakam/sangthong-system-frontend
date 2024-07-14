import { TypeDateFilter } from "@/app/common";
import { TablePaginationConfig } from "antd";

export type TdataBill = {
  id: number;
  billId: string;
  cusId: string;
  cusIdMembersoft?: string | null;
  cusName?: string;
  storeName: string;
  totalPrice: number;
  remark?: string | null;
  billStatus: "NEW" | "INPROGRESS" | "CLOSE";
  billWithdrawStatus: string | null;
  billCheckStatus: string | null;
  packingStatus: string | null;
  paymentType: string;
  paymentPeriod: string;
  shippingAddress: string;
  createdAt: Date | string;
  updatedAt: Date | string;
};
export type TdataBillCreateDto = {};
export type TbillFilter = {
  typeDateFilter?: TypeDateFilter;
  date?: Date | string;
  billId?: string;
  cusId?: string;
};
export type TdataBillUpdateDto = {};
export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: TdataBillCreateDto | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataBill: TdataBill[];
  dataBillCount: number;
};

export type TmanagementDataDetail = {
  pagination: TablePaginationConfig;
  params: TdataBillCreateDto | {};
  loading: boolean;
  dataBillDetail: TdataBillDetail | {};
};

export type TdataBillDetail = {
  id: number;
};
