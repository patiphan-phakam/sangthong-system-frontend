import { IBillSummary, IBillSummaryPriceDaily } from "@/utils/chart-helper";
import { AxiosInstance } from "axios";
import { Dayjs } from "dayjs";
export interface ITDriverServices {
  findBillPrice: (
    startDate: Dayjs,
    endDate: Dayjs
  ) => Promise<IBillSummaryPriceDaily[]>;
  findBillSummary: (
    startDate: Dayjs,
    endDate: Dayjs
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
