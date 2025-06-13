// bill-summary-daily
import { AxiosInstance } from "axios";
export interface ITReportBillervices {
  findReportBill: (
    query: any,
    skip: number,
    take: number,
    sorter: { field: string; order: "asc" | "desc" }
  ) => Promise<{ data: any[]; total: number }>;
  findReportBillSummary: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: any[]; total: number }>;
}

const ReportBillSummaryServices = (
  axiosInstance: AxiosInstance
): ITReportBillervices => {
  const reportBillUrl = "api/bill-summary-daily";
  const reportBillSummaryUrl = "api/bill-summary";

  return {
    findReportBill: async (query, skip, take, sorter) => {
      return await axiosInstance
        .get(`${reportBillUrl}`, {
          params: { query: query, skip: skip, take: take, sorter },
        })
        .then((res) => res.data);
    },
    findReportBillSummary: async (query, skip, take) => {
      return await axiosInstance
        .get(`${reportBillSummaryUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
  };
};
export default ReportBillSummaryServices;
