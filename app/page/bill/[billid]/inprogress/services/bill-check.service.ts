import { AxiosInstance } from "axios";
import {
  TdataBillCheckCreate,
  TdataBillCheckDetail,
  TdataBillCheckUpdate,
} from "../common/bill-check";
import { TdataBill } from "../../../common";

export interface ITBillCheckServices {
  findCheckByBillCheckId: (billCheckId: string) => Promise<any>;
  findCheckByBillId: (billId: string) => Promise<any>;
  createBillCheck: (createForm: TdataBillCheckCreate) => Promise<TdataBill>;
  updateBillCheck: (
    billId: string,
    updateBillCheck: TdataBillCheckUpdate
  ) => Promise<TdataBill>;
  createManyBillCheckDetail: (billId: string) => Promise<any>;
  resetBillCheckDetail: (billId: string) => Promise<any>;
  findBillCheckDetail: (
    query: { billId: string },
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillCheckDetail[]; total: number }>;
}

const BillCheckServices = (
  axiosInstance: AxiosInstance
): ITBillCheckServices => {
  const billCheckUrl = "api/bill-Check";
  const billCheckDetailUrl = "api/bill-Check-detail";
  return {
    findCheckByBillCheckId: async (billCheckId) => {
      return await axiosInstance
        .get(`${billCheckUrl}/${billCheckId}`)
        .then((res) => res.data);
    },
    findCheckByBillId: async (billId) => {
      return await axiosInstance
        .get(`${billCheckUrl}/bill/${billId}`)
        .then((res) => res.data);
    },
    createBillCheck: async (body) => {
      return await axiosInstance
        .post(`${billCheckUrl}`, body)
        .then((res) => res.data);
    },
    updateBillCheck: async (billId, updateBillCheck) => {
      return await axiosInstance
        .patch(`${billCheckUrl}/${billId}`, updateBillCheck)
        .then((res) => res.data);
    },
    createManyBillCheckDetail: async (billId) => {
      return await axiosInstance
        .post(`${billCheckDetailUrl}/${billId}`)
        .then((res) => res.data);
    },
    resetBillCheckDetail: async (billId) => {
      return await axiosInstance
        .patch(`${billCheckDetailUrl}/reset/${billId}`)
        .then((res) => res.data.message);
    },
    findBillCheckDetail: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billCheckDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
  };
};
export default BillCheckServices;
