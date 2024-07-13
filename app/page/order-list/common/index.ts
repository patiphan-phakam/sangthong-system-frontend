import { TablePaginationConfig } from "antd";
export type TOrderFormDto = {
  cusId: string;
  cusNo: string;
  cusName: string;
  storeName: string;
  totalPrice: number;
  remark: string;
  orderStatus: string;
  payment: string;
  address: string;
  paySlipImg: string;
  lineNoti: string;
  coin: number;
};
export type TOrder = {
  id: number;
  orderId: string;
  createdAt: Date;
  updatedAt: Date;
} & TOrderFormDto;
export type TOrderUpdateDto = {
  id: number;
  orderName: string;
};
export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: TOrderFormDto | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  orders: TOrder[];
  orderCount: number;
};
export type TOrderFormSearch = {
  orderId?: string;
  cusNo?: string;
  cusName?: string;
  storeName?: string;
  createdAt?: Date[];
};
