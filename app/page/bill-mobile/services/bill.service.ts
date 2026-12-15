import { AxiosInstance } from "axios";
import {
  TbillDetailLog,
  TBillDetailMobile,
  TbillFilter,
  TBillWithDrawDetail,
  TdataBill,
  TdataBillCreateDto,
  TdataBillDetail,
  TdataBillUpdateDto,
  TdataBillWithdraw,
  TdataBillWithdrawCreate,
  TdataBillWithDrawDetail,
  TdataBillWithdrawDetailCreate,
  TdataBillWithdrawUpdate,
  TUnit,
} from "../common";
import axios from "@/app/lib/axios/axios";
import { default as axiosdefault } from "axios";

export interface ITBillServices {
  findBills: (
    query: TbillFilter,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBill[]; total: number }>;
  findBillById: (billId: string) => Promise<any>;
  createBill: (createForm: any) => Promise<TdataBill>;
  updateBill: (billId: string, createForm: TdataBillUpdateDto) => Promise<any>;
  findBillDetails: (
    query: TbillFilter,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillDetail[]; total: number }>;
  findBysql: (
    query: string,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillDetail[]; total: number }>;
  findBillDetailById: (billDetailId: string) => Promise<any>;
  searchBillDetails: (billDetailId: string) => Promise<any>;
  validateProNum: (bwddId: string, proNum: number) => Promise<any>;
  validateProUnit: (
    bwddId: string,
    proId: number,
    proUnit: string
  ) => Promise<any>;
  validateDuplicate: (bwddId: string) => Promise<any>;
  findWithdrawByBillWithdrawId: (billWithdrawId: string) => Promise<any>;
  findWithdrawByBillId: (billId: string) => Promise<TdataBillWithdraw>;
  createBillWithdraw: (
    createForm: TdataBillWithdrawCreate
  ) => Promise<TdataBill>;
  updateBillWithdraw: (
    billId: string,
    updateBillWithdraw: TdataBillWithdrawUpdate
  ) => Promise<TdataBill>;
  resetBillWithdrawDetail: (billId: string) => Promise<any>;
  validateEndBillWithDraw: (billId: string) => Promise<any>;
  findBillWithDrawDetail: (
    query: { billId: string },
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillWithDrawDetail[]; total: number }>;
  findBillWithdrawDetailMobile: (query: {
    billId: string;
    search: string | undefined;
    status: string | undefined;
  }) => Promise<{
    data: TBillDetailMobile[];
    totalAll: number;
    totalComplete: number;
    totalIncomplete: number;
  }>;
  findBillWithdrawDetailByBillIdAndProId: (
    billId: string,
    proId: string,
    proUuid?: string
  ) => Promise<TBillDetailMobile>;
  findBillWithDrawDetailByBillId: (
    query: TBillWithDrawDetail,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBillWithDrawDetail[]; total: number }>;
  createBillWithdrawDetail: (
    createForm: TdataBillWithdrawDetailCreate
  ) => Promise<any>;
  updateBillWithdrawDetail: (
    bwddId: string,
    status: "NEW" | "INPROGRESS" | "COMPLETE"
  ) => Promise<any>;
  updateBillWithdrawDetailMobile: (bwddId: string, form: any) => Promise<any>;
  createManyBillWithdrawDetail: (billId: string) => Promise<any>;
  createBillLog: (createForm: TbillDetailLog) => Promise<any>;
  findProductUnit: (proId: string) => Promise<TUnit[]>;
  findPriceBySelectProduct: (proId: string, orderPrice: string) => Promise<any>;
  CompleteBill: (id: number) => Promise<any>;
  searchProductBarCodeBill: (
    billId: string,
    id: string
  ) => Promise<{ count: number | null }>;
  findBillsByFrameId: (
    frameId: string,
    skip?: number,
    take?: number
  ) => Promise<{ data: TdataBill[]; total: number }>;
  voiceText: (value: string) => Promise<any>;
}

const BillServices = (axiosInstance: AxiosInstance): ITBillServices => {
  const billUrl = "api/bill";
  const billDetailUrl = "api/bill-detail";
  const billWithdrawUrl = "api/bill-withdraw";
  const billWithdrawDetailUrl = "api/bill-withdraw-detail";
  const billLog = "api/bill-log";
  const productUnit = `api/product-unit`;
  const productPeice = `api/product-price`;
  const productBarcodeUrl = `api/product-barcode`;
  const textspeakUrl = `https://sangthongadmin.com/textspeak`;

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
    //Withdraw Detail
    findBillWithDrawDetail: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billWithdrawDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    findBillWithdrawDetailMobile: async (query) => {
      return await axiosInstance
        .get(`${billWithdrawDetailUrl}/mobile`, {
          params: { query: query },
        })
        .then((res) => res.data);
    },
    findBillWithdrawDetailByBillIdAndProId: async (billId, proId, proUuid) => {
      return await axiosInstance
        .get(
          `${billWithdrawDetailUrl}/find-by-billid-proid/${billId}/${proId}/${proUuid}`
        )
        .then((res) => res.data);
    },
    createBillWithdrawDetail: async (body) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}`, body)
        .then((res) => res.data);
    },
    findBillWithDrawDetailByBillId: async (query, skip, take) => {
      return await axiosInstance
        .get(`${billWithdrawDetailUrl}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    updateBillWithdrawDetail: async (bwddId, status) => {
      return await axiosInstance
        .patch(`${billWithdrawDetailUrl}/${bwddId}`, { status: status })
        .then((res) => res.data);
    },
    updateBillWithdrawDetailMobile: async (bwddId, form) => {
      return await axiosInstance.patch(
        `${billWithdrawDetailUrl}/${bwddId}`,
        form
      );
    },
    createManyBillWithdrawDetail: async (billId) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}/${billId}`)
        .then((res) => res.data);
    },
    validateDuplicate: async (bwddId) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}/validate_duplicate/${bwddId}`)
        .then((res) => res.data.message);
    },
    validateProNum: async (bwddId, value) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}/validate_productnum/${bwddId}`, {
          proNum: value,
        })
        .then((res) => res.data.message);
    },
    validateProUnit: async (bwddId, proId, value) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}/validate_productunit/${bwddId}`, {
          proId: proId,
          proUnitId: value,
        })
        .then((res) => res.data.message);
    },
    resetBillWithdrawDetail: async (billId) => {
      return await axiosInstance
        .patch(`${billWithdrawDetailUrl}/reset/${billId}`)
        .then((res) => res.data.message);
    },
    validateEndBillWithDraw: async (billId) => {
      return await axiosInstance
        .post(`${billWithdrawDetailUrl}/validate_endbill/${billId}`)
        .then((res) => res.data.message);
    },
    //bill log
    createBillLog: async (logData) => {
      return await axiosInstance
        .post(`${billLog}`, logData)
        .then((res) => res.data.message);
    },
    //product unit
    findProductUnit: async (proId) => {
      return await axiosInstance
        .get(`${productUnit}/products/${proId}`)
        .then((res) => res.data);
    },

    findPriceBySelectProduct: async (proId, orderPrice) => {
      return await axiosInstance
        .get(`${productPeice}/product-select`, {
          params: { proid: proId, orderprice: orderPrice },
        })
        .then((res) => res.data);
      return await axiosInstance
        .get(
          `${productPeice}/product-select`
          //    {
          //   params: { proid: proId, orderprice: orderPrice },
          // }
        )
        .then((res) => res.data);
    },
    CompleteBill: async (id: number) => {
      const base = {
        billStatus: "COMPLETE",
      };
      return await axiosInstance
        .patch(`${billUrl}/${id}`, base)
        .then((res) => res.data);
    },
    // Bar Code
    searchProductBarCodeBill: async (billId, id) => {
      return await axiosInstance
        .post(`${productBarcodeUrl}/bill/${billId}/${id}`)
        .then((res) => res.data);
    },
    findBillsByFrameId: async (frameId, skip, take) => {
      return await axiosInstance
        .get(`${billUrl}/bill-by-frame-id/${frameId}`, {
          params: { take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    voiceText: async (value) => {
      return await axiosdefault
        .post(
          `${textspeakUrl}/speak`,
          {
            text: value,
          },
          { responseType: "blob" }
        )
        .then((res) => res.data);
    },
  };
};
export default BillServices;
