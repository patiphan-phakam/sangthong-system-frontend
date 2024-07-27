import { AxiosInstance } from "axios";
import { TOrder, TOrderDetail } from "../common";
import message from "antd/es/message";

export interface ITOrderServices {
  findOrders: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TOrder[]; total: number }>;
  findOrderByOrderId: (orderId: string) => Promise<TOrder>;
  findOrdersDetailsByOrderId: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TOrderDetail[]; total: number }>;
  //   findmoduleBymoduleId: (moduleId: string) => Promise<ITmodules>;
}

const OrderServices = (axiosInstance: AxiosInstance): ITOrderServices => {
  const orderUrl = "api/order";
  const orderDetallUrl = "api/order-detail";
  return {
    findOrders: async (query, skip, take) => {
      console.log({ query: query, skip: skip, take: take });
      return await axiosInstance
        .get(`${orderUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    findOrderByOrderId: async (orderId) => {
      return await axiosInstance
        .get(`${orderUrl}/${orderId}`)
        .then((res) => res.data);
    },
    findOrdersDetailsByOrderId: async (query, skip, take) => {
      return await axiosInstance
        .get(`${orderDetallUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
  };
};
export default OrderServices;
