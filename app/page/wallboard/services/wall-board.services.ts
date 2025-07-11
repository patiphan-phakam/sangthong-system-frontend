import { AxiosInstance } from "axios";
import { IWallboardType } from "../common";

export interface TWallboardBillService {
  findByProId: (proId: string) => Promise<IWallboardType[]>;
}

const WallboardBillServices = (
  axiosInstance: AxiosInstance
): TWallboardBillService => {
  const baseUrl = "api/wallboard-bill";
  return {
    findByProId: async (proId) => {
      return await axiosInstance
        .get(`${baseUrl}/${proId}`)
        .then((res) => res.data);
    },
  };
};
export default WallboardBillServices;
