import { AxiosInstance } from "axios";
import {
  TBillPackDetail,
  TdataBillPackCreate,
  TdataBillPackDetail,
  TdataBillPackUpdate,
} from "../common/bill-pack";
import { TdataBill } from "../../../common";

export interface ITBillPackServices {
  findPackByBillPackId: (billPackId: string) => Promise<any>;
  findPackByBillId: (billId: string) => Promise<any>;
  createBillPack: (createForm: TdataBillPackCreate) => Promise<TdataBill>;
  updateBillPack: (
    billId: string,
    updateBillPack: TdataBillPackUpdate
  ) => Promise<TdataBill>;
  createManyBillPackDetail: (billId: string) => Promise<any>;
  resetBillPackDetail: (billId: string) => Promise<any>;
  findBillPackDetail: (
    query: { billId: string },
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillPackDetail[]; total: number }>;
  findBillPackDetailNoPage: (
    query: TBillPackDetail
  ) => Promise<{ data: TdataBillPackDetail[]; total: number }>;
  validateEndBillPack: (billId: string) => Promise<any>;
  findBillPackDetailByBillId: (
    query: TBillPackDetail,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillPackDetail[]; total: number }>;
  validateProNum: (bcdId: string, proNum: number) => Promise<any>;
  validateProUnit: (
    bcdId: string,
    proId: number,
    proUnit: string
  ) => Promise<any>;
  validateDuplicate: (bcdId: string) => Promise<any>;
  updateBillPackDetail: (
    bcdId: string,
    status: "NEW" | "INPROGRESS" | "COMPLETE"
  ) => Promise<any>;
  findPackImageByBillPackId: (billPackId: string) => Promise<any>;
  findPackImageFormDriverDetail: (
    frameId: string,
    cusIdMembersoft: string
  ) => Promise<any>;
  uploadBillPackImage: (billId: string, form: any) => Promise<any>;
  deleteBillPackImageByBpiId: (bpiId: string) => Promise<any>;
  saveBillPack: (billId: string) => Promise<any>;
}

const BillPackServices = (axiosInstance: AxiosInstance): ITBillPackServices => {
  const billPackUrl = "api/bill-pack";
  const billPackDetailUrl = "api/bill-pack-detail";
  const billPackImagesUrl = "api/bill-pack-images";

  return {
    findPackByBillPackId: async (billPackId) => {
      return await axiosInstance
        .get(`${billPackUrl}/${billPackId}`)
        .then((res) => res.data);
    },
    findPackByBillId: async (billId) => {
      return await axiosInstance
        .get(`${billPackUrl}/bill/${billId}`)
        .then((res) => res.data);
    },

    createBillPack: async (body) => {
      return await axiosInstance
        .post(`${billPackUrl}`, body)
        .then((res) => res.data);
    },
    updateBillPack: async (billId, updateBillPack) => {
      return await axiosInstance
        .patch(`${billPackUrl}/${billId}`, updateBillPack)
        .then((res) => res.data);
    },
    createManyBillPackDetail: async (billId) => {
      return await axiosInstance
        .post(`${billPackDetailUrl}/${billId}`)
        .then((res) => res.data);
    },
    resetBillPackDetail: async (billId) => {
      return await axiosInstance
        .patch(`${billPackDetailUrl}/reset/${billId}`)
        .then((res) => res.data.message);
    },
    findBillPackDetail: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billPackDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    findBillPackDetailNoPage: async (query) => {
      return await axiosInstance
        .get(`${billPackDetailUrl}/nopage`, {
          params: { query: query },
        })
        .then((res) => res.data);
    },
    validateEndBillPack: async (billId) => {
      return await axiosInstance
        .post(`${billPackDetailUrl}/validate_endbill/${billId}`)
        .then((res) => res.data.message);
    },
    findBillPackDetailByBillId: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billPackDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    validateDuplicate: async (bcdId) => {
      return await axiosInstance
        .post(`${billPackDetailUrl}/validate_duplicate/${bcdId}`)
        .then((res) => res.data.message);
    },
    validateProNum: async (bcdId, value) => {
      return await axiosInstance
        .post(`${billPackDetailUrl}/validate_productnum/${bcdId}`, {
          proNum: value,
        })
        .then((res) => res.data.message);
    },
    validateProUnit: async (bcdId, proId, value) => {
      return await axiosInstance
        .post(`${billPackDetailUrl}/validate_productunit/${bcdId}`, {
          proId: proId,
          proUnitId: value,
        })
        .then((res) => res.data.message);
    },
    updateBillPackDetail: async (bcdId, status) => {
      return await axiosInstance
        .patch(`${billPackDetailUrl}/${bcdId}`, { status: status })
        .then((res) => res.data);
    },
    findPackImageByBillPackId: async (billPackId) => {
      return await axiosInstance
        .get(`${billPackImagesUrl}/bill/${billPackId}`)
        .then(({ data }) => data);
    },
    findPackImageFormDriverDetail: async (frameId, cusIdMembersoft) => {
      return await axiosInstance
        .get(`${billPackImagesUrl}/driver-detail/${frameId}/${cusIdMembersoft}`)
        .then(({ data }) => data);
    },
    uploadBillPackImage: async (billId, data) => {
      return await axiosInstance
        .post(`${billPackImagesUrl}/upload/${billId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data);
    },
    deleteBillPackImageByBpiId: async (bpiId: string) => {
      return await axiosInstance
        .delete(`${billPackImagesUrl}/${bpiId}`)
        .then(({ data }) => data);
    },
    saveBillPack: async (billId) => {
      return await axiosInstance
        .patch(`${billPackDetailUrl}/save/${billId}`)
        .then((res) => res);
    },
  };
};
export default BillPackServices;
