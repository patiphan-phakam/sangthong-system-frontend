import { TablePaginationConfig } from "antd";
import { TdataBill, TdataBillCreateDto } from "../../../common";

export type TmanagementDataBillPack = {
  pagination: TablePaginationConfig;
  params: TdataBillCreateDto;
  loading: boolean;
  dataBillPackDetail: TdataBillPackDetail[];
  dataBillPackDetailCount: number;
  dataBill: TdataBill | null;
  dataBillPack: TdataBillPack | null;
  dataBillPackImage: TdataBillPackImages[];
};

export type TdataBillPack = {
  id: number;
  billPackId: string;
  billId: string;
  status: "NEW" | "INPROGRESS" | "COMPLETE" | "PAUSE" | "EDIT";
  userId: string;
  completeAt: string | Date | null;
  createdAt: string | Date | null;
  updatedAt: string | Date | null;
};

export type TdataBillPackDetail = {
  id: number;
  bcdId?: string;
  billId: string;
  orderNum: string;
  proId: string;
  proImage: string;
  proNo?: string | null;
  proName?: string | null;
  proNum?: number;
  proUnit?: string | null;
  proPrice?: string | null;
  proPriceTotal?: string | null;
  status?: string | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
};

export type TdataBillPackCreate = {
  billId: string;
  status: string;
};

export type TdataBillPackUpdate = {
  status: "NEW" | "INPROGRESS" | "COMPLETE" | "PAUSE";
  completeAt?: string | Date | null;
};

export type TdataBillPackDetailCreate = {
  bcdId: string;
  billId: string;
  orderNum: string;
  proId: string;
  proNo: string;
  proName: string;
  proNum: number | string | null;
  proUnit: string;
  proPrice: string;
  proPriceTotal: string;
  status: string;
};

export type TBillPackDetail = {
  billId: string;
};
export type TdataBillPackImages = {
  id: number;
  bpiId: string;
  billCheckId: string;
  image: string;
};
