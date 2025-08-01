import { AxiosInstance } from "axios";
import { TDataSource } from "../common";
import { TDriverDetail } from "@/app/page/driver/common";

export interface TService {
  findAll: (
    take: number,
    skip: number,
    params: any
  ) => Promise<{
    data: TDataSource[];
    total: number;
  }>;
  findByDriverId: (driverId: string) => Promise<TDataSource>;
  findByDriverDetailId: (
    driverId: string
  ) => Promise<TDriverDetail | undefined>;
}
const ReportDriverServices = (axiosInstance: AxiosInstance): TService => {
  const baseUrl = `/api/driver`;
  const baseUrlDetail = `/api/driver-detail`;
  return {
    findAll: async (take, skip, params) => {
      return await axiosInstance
        .get(`${baseUrl}`, { params: { take, skip, query: params } })
        .then((res) => res.data);
    },
    findByDriverId: async (driverId) => {
      return await axiosInstance
        .get(`${baseUrl}/${driverId}`)
        .then((res) => res.data);
    },
    findByDriverDetailId: async (driverId) => {
      return await axiosInstance
        .get(`${baseUrlDetail}/${driverId}`)
        .then((res) => res.data);
    },
  };
};
export default ReportDriverServices;
