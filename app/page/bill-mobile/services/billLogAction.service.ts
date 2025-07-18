import { AxiosInstance } from "axios";
import { BillLogActionCreateManyInput } from "../common/billLogAction";

export interface ITBillLogActionServices {
  create: (data: BillLogActionCreateManyInput) => Promise<{ total: number }>;
}

const BillLogActionServices = (
  axiosInstance: AxiosInstance
): ITBillLogActionServices => {
  const BillLogActionUrl = "api/bill-log-action";

  return {
    create: async (data) => {
      return await axiosInstance
        .post(`${BillLogActionUrl}`, data)
        .then((res) => res.data);
    },
  };
};

export default BillLogActionServices;
