import { AxiosInstance } from "axios";
import {
  TBillCheckDetail,
  TBillCheckDetailMobile,
  TdataBillCheckCreate,
  TdataBillCheckDetail,
  TdataBillCheckUpdate,
} from "../common/bill-check";
import { TdataBill } from "../../../common";
import { UploadFile } from "antd";
import { log } from "console";
import { ExtendedDataBillCheckDetail } from "../components/bill-detail-scanner";

export interface ITBillCheckServices {
  findCheckByBillCheckId: (billCheckId: string) => Promise<any>;
  findCheckByBillId: (billId: string) => Promise<any>;
  findCheckImageByBillCheckId: (billCheckId: string) => Promise<any>;
  findCheckImageFormDriverDetail: (
    frameId: string,
    cusIdMembersoft: string
  ) => Promise<any>;
  getBillCheckImageFileByBciId: (bciId: string) => Promise<any>;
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
  validateEndBillCheck: (billId: string) => Promise<any>;
  findBillCheckDetailByBillId: (
    query: TBillCheckDetail,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillCheckDetail[]; total: number }>;
  findBillCheckDetailByBillIdAndProId: (
    billId: string,
    proId: string,
    proUuid?: string
  ) => Promise<TBillCheckDetailMobile>;
  findBillCheckDetailMobile: (query: {
    billId: string;
    search: string | undefined;
    status: string | undefined;
    pagination?: { skip: number; take: number };
  }) => Promise<{
    data: TBillCheckDetailMobile[];
    totalAll: number;
    totalComplete: number;
    totalIncomplete: number;
  }>;
  validateProNum: (bcdId: string, proNum: number) => Promise<any>;
  validateProUnit: (
    bcdId: string,
    proId: number,
    proUnit: string
  ) => Promise<any>;
  validateDuplicate: (bcdId: string) => Promise<any>;
  updateBillCheckDetail: (
    bcdId: string,
    status: "NEW" | "INPROGRESS" | "COMPLETE"
  ) => Promise<any>;
  updateBillCheckDetailMobile: (bcdId: string, form: any) => Promise<any>;
  uploadBillCheckImage: (billId: string, form: any) => Promise<any>;
  deleteBillCheckImageByBciId: (bciId: string) => Promise<any>;
  searchProductBarCodeBillCheck: (
    billId: string,
    id: string
  ) => Promise<{ count: number | null }>;
  listScans: (query: {
    billId: string;
    search: string | undefined;
    status: string | undefined;
  }) => Promise<[]>;
  updateScanner: (
    billId: string,
    bcdId: string,
    body: ExtendedDataBillCheckDetail
  ) => Promise<any>;
}

const BillCheckServices = (
  axiosInstance: AxiosInstance
): ITBillCheckServices => {
  const billCheckUrl = "api/bill-Check";
  const billCheckDetailUrl = "api/bill-Check-detail";
  const billCheckImagesUrl = "api/bill-check-images";
  const productBarcodeUrl = `api/product-barcode`;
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
    findCheckImageByBillCheckId: async (billCheckId) => {
      return await axiosInstance
        .get(`${billCheckImagesUrl}/bill/${billCheckId}`)
        .then(({ data }) => data);
    },
    findCheckImageFormDriverDetail: async (frameId, cusIdMembersoft) => {
      return await axiosInstance
        .get(
          `${billCheckImagesUrl}/driver-detail/${frameId}/${cusIdMembersoft}`
        )
        .then(({ data }) => data);
    },
    getBillCheckImageFileByBciId: async (bciId: string) => {
      return await axiosInstance
        .get(`${billCheckImagesUrl}/${bciId}`)
        .then(({ data }) => data);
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
    validateEndBillCheck: async (billId) => {
      return await axiosInstance
        .post(`${billCheckDetailUrl}/validate_endbill/${billId}`)
        .then((res) => res.data.message);
    },
    findBillCheckDetailByBillId: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billCheckDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    findBillCheckDetailByBillIdAndProId: async (billId, proId, proUuid) => {
      return await axiosInstance
        .get(
          `${billCheckDetailUrl}/find-by-billid-proid/${billId}/${proId}/${proUuid}`
        )
        .then((res) => res.data);
    },
    findBillCheckDetailMobile: async (query) => {
      return await axiosInstance
        .get(`${billCheckDetailUrl}/mobile`, {
          params: { query: query },
        })
        .then((res) => res.data);
    },
    validateDuplicate: async (bcdId) => {
      return await axiosInstance
        .post(`${billCheckDetailUrl}/validate_duplicate/${bcdId}`)
        .then((res) => res.data.message);
    },
    validateProNum: async (bcdId, value) => {
      return await axiosInstance
        .post(`${billCheckDetailUrl}/validate_productnum/${bcdId}`, {
          proNum: value,
        })
        .then((res) => res.data.message);
    },
    validateProUnit: async (bcdId, proId, value) => {
      return await axiosInstance
        .post(`${billCheckDetailUrl}/validate_productunit/${bcdId}`, {
          proId: proId,
          proUnitId: value,
        })
        .then((res) => res.data.message);
    },
    updateBillCheckDetail: async (bcdId, status) => {
      return await axiosInstance
        .patch(`${billCheckDetailUrl}/${bcdId}`, { status: status })
        .then((res) => res.data);
    },
    updateBillCheckDetailMobile: async (bcdId, form) => {
      return await axiosInstance.patch(`${billCheckDetailUrl}/${bcdId}`, form);
    },
    uploadBillCheckImage: async (billId, data) => {
      return await axiosInstance
        .post(`${billCheckImagesUrl}/upload/${billId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data);
    },
    deleteBillCheckImageByBciId: async (bciId: string) => {
      return await axiosInstance
        .delete(`${billCheckImagesUrl}/${bciId}`)
        .then(({ data }) => data);
    },
    // Bar Code
    searchProductBarCodeBillCheck: async (billId, id) => {
      return await axiosInstance
        .post(`${productBarcodeUrl}/billCheck/${billId}/${id}`)
        .then((res) => res.data);
    },
    listScans: async (query) => {
      return await axiosInstance
        .get(`${billCheckDetailUrl}/mobile-scanner`, {
          params: { query: query },
        })
        .then((res) => res.data);
    },
    updateScanner: async (billId, bcdId, body) => {
      return await axiosInstance
        .patch(`${billCheckDetailUrl}/update-bill-check/${billId}/${bcdId}`, {
          body,
        })
        .then((res) => res.data);
    },
  };
};
export default BillCheckServices;
