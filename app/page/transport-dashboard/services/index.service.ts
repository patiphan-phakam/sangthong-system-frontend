import { AxiosInstance } from "axios";
import { TTransportActionDashboard, TTransportDashboard } from "../common";

export interface TTransportDashboardService {
  findAction: (
    query: object,
    take: number,
    skip: number
  ) => Promise<{ data: TTransportActionDashboard[]; count: number }>;
  findTransportDashboard: (
    query: object,
    take: number,
    skip: number
  ) => Promise<{
    data: TTransportDashboard[];
    count: number;
  }>;
  countFindAction: () => Promise<number>;
  countTransportDashboard: () => Promise<number>;
  countTransportDashboardStore: () => Promise<{
    totalStores: number;
    completedStores: number;
  }>;
}

const TransportDashboardServices = (
  axiosInstance: AxiosInstance
): TTransportDashboardService => {
  const baseUrlAction = "api/transport-action-dashboard";
  const baseUrlTransport = "api/transport-dashboard";
  return {
    findAction: async (query, take, skip) => {
      return await axiosInstance
        .get(`${baseUrlAction}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    findTransportDashboard: async (query, take, skip) => {
      return await axiosInstance
        .get(`${baseUrlTransport}`, {
          params: { query: query, take: take, skip: skip },
        })
        .then((res) => res.data);
    },
    countFindAction: async () => {
      return await axiosInstance
        .get(`${baseUrlAction}/count`)
        .then((res) => res.data);
    },
    countTransportDashboard: async () => {
      return await axiosInstance
        .get(`${baseUrlTransport}/count`)
        .then((res) => res.data);
    },
    countTransportDashboardStore: async () => {
      return await axiosInstance
        .get(`${baseUrlTransport}/count-store`)
        .then((res) => res.data);
    },
  };
};
export default TransportDashboardServices;
