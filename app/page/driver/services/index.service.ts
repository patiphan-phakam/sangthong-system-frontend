import { AxiosInstance } from "axios";
import {
  TDriver,
  TDriverCreateDto,
  TDriverDetail,
  TDriverDetailCreateDto,
} from "../common";

export interface ITDriverServices {
  create: (data: TDriverCreateDto) => Promise<TDriver>;
  findAll: (
    take: number,
    skip: number,
    params: any
  ) => Promise<{
    data: TDriver[];
    total: number;
  }>;
  findByDriverId: (driverId: string) => Promise<TDriver>;
  //DriverDetail
  driverDetailFindByTrid: (trid: string) => Promise<TDriverDetail[]>;
  driverDetailCreateMany: (data: TDriverDetailCreateDto[]) => Promise<TDriver>;
}
const FrameServices = (axiosInstance: AxiosInstance): ITDriverServices => {
  const driverUrl = "api/driver";
  const driverDetailUrl = "api/driver-detail";
  return {
    create: async (data) => {
      return await axiosInstance
        .post(`${driverUrl}`, data)
        .then((res) => res.data);
    },
    findAll: async (take, skip, params) => {
      return await axiosInstance
        .get(`${driverUrl}`, { params: { take, skip, query: params } })
        .then((res) => res.data);
    },
    findByDriverId: async (driverId) => {
      return await axiosInstance
        .get(`${driverUrl}/${driverId}`)
        .then((res) => res.data);
    },

    //DriverDetail
    driverDetailFindByTrid: async (trid) => {
      return await axiosInstance
        .get(`${driverDetailUrl}/tr/${trid}`)
        .then((res) => res.data);
    },
    driverDetailCreateMany: async (data) => {
      return await axiosInstance
        .post(`${driverDetailUrl}/many`, data)
        .then((res) => res.data);
    },
  };
};
export default FrameServices;
