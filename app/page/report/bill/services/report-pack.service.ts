import { AxiosInstance } from "axios";
import { TDatasourceReport } from "../common";

export interface ITReportBillervices {
  findReportBill: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TDatasourceReport[]; total: number }>;
}

const ReportBillServices = (axiosInstance: AxiosInstance): ITReportBillervices => {
  const reportBillUrl = "api/report-bill";
  return {
    findReportBill: async (query, skip, take) => {
      return await axiosInstance
        .get(`${reportBillUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
  };
};
export default ReportBillServices;
