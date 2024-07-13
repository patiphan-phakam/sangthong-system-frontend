import { TypeDateFilter } from "@/app/common";
import { TablePaginationConfig } from "antd";

export type TdataBill = {
  id: number;
  date: Date | string;
  billId: string;
  cusId: string;
  marketName: string;
  cusName: string;
  sum: string | number;
};
export type TdataBillCreateDto = {};
export type TbillFilter = {
  typeDateFilter?: TypeDateFilter;
  date?: Date | string;
  billId?: string;
  cusId?: string;
  skip?: number;
  take?: number;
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
