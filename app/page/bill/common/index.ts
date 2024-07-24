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

//--->>bill detail<<---//

export type TmanagementDataDetail = {
  pagination: TablePaginationConfig;
  params: TdataBillCreateDto | {};
  loading: boolean;
  dataBillDetail: TdataBillDetail[];
  dataBillDetailCount: number;
  dataBill: TdataBill | null;
  dataBillWithdraw: TdataBillWithdraw | null;
};

export type TbillDetailFilter = {
  product: string;
};

export type TdataBillDetail = {
  id: number;
  billDetailId: string;
  billId: string;
  orderId: string;
  orderNum: string;
  proId: string;
  proNo: string;
  proName: string;
  proNum: number;
  proUnit: string;
  proPrice: string;
  proPriceTotal: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  status?: string | null;
};

//--->>bill Withdraw<<---//

export type TdataBillWithdrawCreate = {
  billId: string;
  status: string;
};

export type TdataBillWithdraw = {
  id: number;
  billWithdrawId: string;
  billId: string;
  status: "NEW" | "INPROGRESS" | "COMPLETE";
  userId: string;
  completeAt: string | Date | null;
  createdAt: string | Date | null;
  updatedAt: string | Date | null;
};

//--->>bill Withdraw detail<<---//

export type TdataBillWithdrawDetailCreate = {
  billId: string;
  orderNum: string;
  proId: string;
  proNo?: string | null;
  proName?: string | null;
  proNum?: number | string | null;
  proUnit?: string | null;
  proPrice?: string | null;
  proPriceTotal?: string | null;
  status?: string | null;
};
