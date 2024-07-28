import { AxiosInstance } from "axios";
import {
  TbillFilter,
  TdataBill,
  TdataBillCreateDto,
  TdataBillDetail,
  TdataBillUpdateDto,
  TdataBillWithdrawCreate,
  TdataBillWithdrawDetailCreate,
  TdataBillWithdrawUpdate,
} from "../common";

export interface ITBillServices {
  findBills: (
    query: TbillFilter,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBill[]; total: number }>;
  findBillById: (billId: string) => Promise<any>;
  createBill: (createForm: TdataBillCreateDto) => Promise<TdataBill>;
  updateBill: (billId: string, createForm: TdataBillUpdateDto) => Promise<any>;
  findBillDetails: (
    query: TbillFilter,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillDetail[]; total: number }>;
  findBysql: (
    billId: string,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillDetail[]; total: number }>;
  findBillDetailById: (billDetailId: string) => Promise<any>;
  searchBillDetails: (billDetailId: string) => Promise<any>;
  validateProNum: (billDetailId: string, proNum: number) => Promise<any>;
  validateProUnit: (billDetailId: string, proUnit: string) => Promise<any>;
  validateDuplicate: (billId: string, proNo: string) => Promise<any>;
  findWithdrawByBillWithdrawId: (billWithdrawId: string) => Promise<any>;
  findWithdrawByBillId: (billId: string) => Promise<any>;
  createBillWithdraw: (
    createForm: TdataBillWithdrawCreate
  ) => Promise<TdataBill>;
  updateBillWithdraw: (
    billId: string,
    updateBillWithdraw: TdataBillWithdrawUpdate
  ) => Promise<TdataBill>;
  validateEndBillWithDraw: (billId: string) => Promise<any>;
  createBillWithdrawDetail: (
    createForm: TdataBillWithdrawDetailCreate
  ) => Promise<any>;
}

const BillServices = (axiosInstance: AxiosInstance): ITBillServices => {
  const billUrl = "api/bill";
  const billDetailUrl = "api/bill-detail";
  const billWithdrawUrl = "api/bill-withdraw";
  const billWithdrawDetailUrl = "api/bill-withdraw-detail";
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
    findBysql: async (billId, skip, take) => {
      return await axiosInstance
        .get(`${billDetailUrl}/findbysql/${billId}`, {
          params: { take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    findBillDetailById: async (billDetailId) => {
      return await axiosInstance
        .get(`${billDetailUrl}/${billDetailId}`, {})
        .then((res) => res.data);
    },
    searchBillDetails: async (billDetailId) => {
      return await axiosInstance
        .get(`${billDetailUrl}/search/${billDetailId}`)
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
    findWithdrawByBillWithdrawId: async (billWithdrawId) => {
      return await axiosInstance
        .get(`${billWithdrawUrl}/${billWithdrawId}`)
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
    updateBillWithdraw: async (billId, updateBillWithdraw) => {
      return await axiosInstance
        .patch(`${billWithdrawUrl}/${billId}`, updateBillWithdraw)
        .then((res) => res.data);
    },
    validateEndBillWithDraw: async (billId) => {
      return await axiosInstance
        .post(`${billWithdrawUrl}/validate_endbill/${billId}`)
        .then((res) => res.data.message);
    },
    //Withdraw Detail
    createBillWithdrawDetail: async (body) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}`, body)
        .then((res) => res.data);
    },
    validateDuplicate: async (billId, proNo) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}/validate_duplicate/${billId}`, {
          proNo: proNo,
        })
        .then((res) => res.data.message);
    },
  };
};
export default BillServices;
