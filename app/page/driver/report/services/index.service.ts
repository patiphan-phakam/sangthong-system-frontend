import { AxiosInstance } from "axios";
import { TDataSource } from "../common";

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
}
const ReportDriverServices = (axiosInstance: AxiosInstance): TService => {
  const baseUrl = `/api/driver`;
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
  };
};
export default ReportDriverServices;
