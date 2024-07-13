import { AxiosInstance } from "axios";
import { TOrder } from "../common";
import message from "antd/es/message";

export interface ITOrderServices {
  findOrders: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TOrder[]; total: number }>;
  //   findmoduleBymoduleId: (moduleId: string) => Promise<ITmodules>;
}

const OrderServices = (axiosInstance: AxiosInstance): ITOrderServices => {
  const orderUrl = "api/order";
  return {
    findOrders: async (query, skip, take) => {
      return await axiosInstance
        .get(`${orderUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
  };
};
export default OrderServices;
