import { AxiosInstance } from "axios";
import {
  TbillFilter,
  TdataBill,
  TdataBillCreateDto,
  TdataBillDetail,
} from "../common";

export interface ITBillServices {
  findBills: (
    query: TbillFilter,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBill[]; total: number }>;
  findBillById: (billId: string) => Promise<any>;
  createBill: (createForm: TdataBillCreateDto) => Promise<TdataBill>;
  updateBill: (billId: string, createForm: TdataBillCreateDto) => Promise<any>;
  findBillDetails: (
    query: TbillFilter,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillDetail[]; total: number }>;
}

const BillServices = (axiosInstance: AxiosInstance): ITBillServices => {
  const billUrl = "api/bill";
  const billDetailUrl = "api/bill-detail";
  return {
    findBills: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    findBillById: async (billId) => {
      return await axiosInstance
        .get(`${billUrl}/${billId}`)
        .then((res) => res.data);
    },
    createBill: async (from) => {
      return await axiosInstance.post(`${billUrl}`, from);
    },
    updateBill: async (billId, from) => {
      return await axiosInstance.patch(`${billUrl}/${billId}`, from);
    },
    findBillDetails: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
  };
};
export default BillServices;
