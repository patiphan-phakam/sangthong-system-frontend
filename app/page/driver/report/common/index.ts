import { TablePaginationConfig } from "antd";

export type TFilter = {
  date: string | Date;
  startDate?: string;
  endDate?: string;
};

export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: {};
  loading: boolean;
  dataReportBill: TDataSource[];
  dataReportBillCount: number;
};
export type TDataSource = {
  id: number;
  detailnames: string;
  createAt?: string;
  updateAt?: string;
  car: string;
  username: string;
  status: string;
};
