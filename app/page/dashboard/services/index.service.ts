import { IBillSummary, IBillSummaryPriceDaily } from "@/utils/chart-helper";
import { AxiosInstance } from "axios";
export interface ITDriverServices {
  findBillPrice: (
    startDate: Date | undefined,
    endDate: Date | undefined
  ) => Promise<IBillSummaryPriceDaily[]>;
  findBillSummary: (
    startDate: Date | undefined,
    endDate: Date | undefined
  ) => Promise<IBillSummary[]>;
}
const DashboardService = (axiosInstance: AxiosInstance): ITDriverServices => {
  const billPricce = "api/bill-summary-price-daily";
  const billSummary = "api/bill-summary-dashboard";
  return {
    findBillPrice: async (startDate, endDate) => {
      return await axiosInstance
        .get(`${billPricce}?startDate=${startDate}&endDate=${endDate}`)
        .then((res) => res.data);
    },
    findBillSummary: async (startDate, endDate) => {
      return await axiosInstance
        .get(`${billSummary}?startDate=${startDate}&endDate=${endDate}`)
        .then((res) => res.data);
    },
  };
};
export default DashboardService;
