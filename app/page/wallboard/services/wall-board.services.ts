import { AxiosInstance } from "axios";
import { IWallboardType } from "../common";

export interface TWallboardBillService {
  findByProId: (proId: string) => Promise<IWallboardType[]>;
}

const WallboardBillServices = (
  axiosInstance: AxiosInstance
): TWallboardBillService => {
  const productUrl = "api/product-unit";
  return {
    findByProId: async (proId) => {
      return await axiosInstance
        .get(`${productUrl}/products/${proId}`)
        .then((res) => res.data);
    },
  };
};
export default WallboardBillServices;
