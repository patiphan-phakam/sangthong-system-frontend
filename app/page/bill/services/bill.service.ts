import { AxiosInstance } from "axios";
import { TbillFilter, TdataBill, TdataBillCreateDto } from "../common";

export interface ITBillServices {
  findBills: (
    query: TbillFilter
  ) => Promise<{ data: TdataBill[]; total: number }>;
  createBill: (createForm: TdataBillCreateDto) => Promise<TdataBill>;
  updateBill: (billId: string, createForm: TdataBillCreateDto) => Promise<any>;
}

const BillServices = (axiosInstance: AxiosInstance): ITBillServices => {
  const billUrl = "api/bill";
  return {
    findBills: async (query) => {
      return await axiosInstance
        .get(`${billUrl}`, {
          params: query,
        })
        .then((res) => res.data);
    },
    createBill: async (from) => {
      return await axiosInstance.post(`${billUrl}`, from);
    },
    updateBill: async (billId, from) => {
      return await axiosInstance.patch(`${billUrl}/${billId}`, from);
    },
  };
};
export default BillServices;
