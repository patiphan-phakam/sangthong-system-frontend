import { TablePaginationConfig } from "antd";

export type TOrder = {
  id: number;
  orderId: string;
  createdAt: Date;
  updatedAt: Date;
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
export type TOrderDetail = {
  id: number;
  orderDetailId: string;
  orderId: string;
  orderNum: string;
  proId: string;
  proNo?: string;
  proName?: string;
  proNum?: number;
  proUnit?: string;
  proPrice?: string;
  proPriceTotal?: string;
  createdAt: Date;
  updatedAt: Date;
};
export type TmanagementOrder = {
  pagination: TablePaginationConfig;
  params: TOrderFormSearch | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  orders: TOrder[];
  orderCount: number;
};
export type TmanagementOrderDetail = {
  pagination: TablePaginationConfig;
  params: TOrderFormSearch | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  order?: TOrder;
  orderDetails: TOrderDetail[];
  orderDetailCount: number;
};
export type TOrderFormSearch = {
  orderId?: string;
  cusNo?: string;
  cusName?: string;
  storeName?: string;
  createdAt?: Date[];
  startDate: string;
  endDate: string;
};
export type TOrderDetailFormSearch = {
  proNo?: string;
  proName?: string;
};
