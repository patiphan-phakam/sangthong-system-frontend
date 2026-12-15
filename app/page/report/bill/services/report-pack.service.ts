import { AxiosInstance } from "axios";
import {
  TbillPackImages,
  TDatasourceReport,
  TReportBillApiDetail,
  TReportBillDetail,
} from "../common";

export interface ITReportBillervices {
  findReportBill: (
    query: any,
    skip: number,
    take: number,
    sorter: { field: string; order: "asc" | "desc" }
  ) => Promise<{ data: TDatasourceReport[]; total: number }>;
  findReportBillDetailByBillId: (
    billId: string
  ) => Promise<TReportBillDetail[]>;
  findImageReportBillDetailByBillId: (
    billId: string
  ) => Promise<TbillPackImages>;
  findReportBillDetailApiByBillId: (
    billId: string
  ) => Promise<TReportBillApiDetail[]>;
}

const ReportBillServices = (
  axiosInstance: AxiosInstance
): ITReportBillervices => {
  const reportBillUrl = "api/report-bill";
  return {
    findReportBill: async (query, skip, take, sorter) => {
      return await axiosInstance
        .get(`${reportBillUrl}`, {
          params: { query: query, skip: skip, take: take, sorter },
        })
        .then((res) => res.data);
    },
    findReportBillDetailByBillId: async (billId) => {
      return await axiosInstance
        .get(`${reportBillUrl}/${billId}`)
        .then((res) => res.data);
    },
    findImageReportBillDetailByBillId: async (billId) => {
      return await axiosInstance
        .get(`${reportBillUrl}/image/${billId}`)
        .then((res) => res.data);
    },
    findReportBillDetailApiByBillId: async (billId) => {
      return await axiosInstance
        .get(`${reportBillUrl}/vender/${billId}`)
        .then((res) => res.data);
    },
  };
};
export default ReportBillServices;
