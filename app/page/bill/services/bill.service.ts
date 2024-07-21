import { AxiosInstance } from "axios";
import {
  TbillFilter,
  TdataBill,
  TdataBillCreateDto,
  TdataBillDetail,
  TdataBillWithdrawCreate,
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
  findBillDetailById: (billDetailId: string) => Promise<any>;
  validateProNum: (billDetailId: string, proNum: number) => Promise<any>;
  validateProUnit: (billDetailId: string, proUnit: string) => Promise<any>;
  findWithdrawByBillWithdrawId: (billId: string) => Promise<any>;
  findWithdrawByBillId: (billId: string) => Promise<any>;
  createBillWithdraw: (
    createForm: TdataBillWithdrawCreate
  ) => Promise<TdataBill>;
}

const BillServices = (axiosInstance: AxiosInstance): ITBillServices => {
  const billUrl = "api/bill";
  const billDetailUrl = "api/bill-detail";
  const billWithdrawUrl = "api/bill-withdraw";
  return {
    //Bill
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
    //Detail
    findBillDetails: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    findBillDetailById: async (billDetailId) => {
      return await axiosInstance
        .get(`${billDetailUrl}/${billDetailId}`, {})
        .then((res) => res.data);
    },
    validateProNum: async (billDetailId, value) => {
      return await axiosInstance
        .post(`${billDetailUrl}/validate_productnum/${billDetailId}`, {
          proNum: value,
        })
        .then((res) => res.data.message);
    },
    validateProUnit: async (billDetailId, value) => {
      return await axiosInstance
        .post(`${billDetailUrl}/validate_productunit/${billDetailId}`, {
          proUnit: value,
        })
        .then((res) => res.data.message);
    },
    //Withdraw
    findWithdrawByBillWithdrawId: async (billId) => {
      return await axiosInstance
        .get(`${billWithdrawUrl}/${billId}`)
        .then((res) => res.data);
    },
    findWithdrawByBillId: async (billId) => {
      return await axiosInstance
        .get(`${billWithdrawUrl}/bill/${billId}`)
        .then((res) => res.data);
    },
    createBillWithdraw: async (body) => {
      return await axiosInstance
        .post(`${billWithdrawUrl}`, body)
        .then((res) => res.data);
    },
  };
};
export default BillServices;
