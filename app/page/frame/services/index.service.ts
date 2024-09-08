import { AxiosInstance } from "axios";
import {
  ITCustomer,
  ITTransport,
  TdataTransport,
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
} from "../common";
import message from "antd/es/message";
import { TdataBill } from "../../bill/common";

export interface ITtransportServices {
  findTransports: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TdataTransport[]; total: number }>;

  findTransportsByTptlId: (tptlId: string) => Promise<TdataTransport>;
  findTransportsLineByTptlId: (
    tptlId: string
  ) => Promise<{ data: ITTransport[]; total: number }>;
  findCustomerList: () => Promise<ITCustomer[]>;
  findBillsByTransportationLine: (tptlId: string) => Promise<TdataBill[]>;
  //   findtransportBytransportId: (transportId: string) => Promise<ITtransports>;
  createTransport: (
    createForm: TdataTransportCreateDto
  ) => Promise<TdataTransport>;
  updateTransport: (
    transportId: string,
    createForm: TdataTransportUpdateDto
  ) => Promise<any>;
  setTranspotLine: (tptlId: string, form: any[]) => Promise<any>;
}

const TransportServices = (
  axiosInstance: AxiosInstance
): ITtransportServices => {
  const transportUrl = "api/transportation-line";
  const customerUrl = "api/customer";
  const billUrl = "api/bill";
  const transportationLineUrl = "api/transportation-line-customer";
  return {
    findTransports: async (query, skip, take) => {
      return await axiosInstance
        .get(`${transportUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    findTransportsByTptlId: async (tptlId) => {
      return await axiosInstance
        .get(`${transportUrl}/${tptlId}`)
        .then((res) => res.data);
    },
    findTransportsLineByTptlId: async (tptlId) => {
      return await axiosInstance
        .get(`${transportationLineUrl}`, {
          params: { query: { tptlId: tptlId } },
        })
        .then((res) => res.data);
    },
    findCustomerList: async () => {
      return await axiosInstance
        .get(`${customerUrl}/find-list`)
        .then((res) => res.data);
    },
    findBillsByTransportationLine: async (tptlId) => {
      return await axiosInstance
        .get(`${billUrl}/bill-by-transportation-line/${tptlId}`)
        .then((res) => res.data);
    },
    createTransport: async (from) => {
      return await axiosInstance.post(`${transportUrl}`, from);
    },
    updateTransport: async (transportId, from) => {
      return await axiosInstance.patch(`${transportUrl}/${transportId}`, from);
    },
    setTranspotLine: async (transportId, from) => {
      return await axiosInstance.post(
        `${transportationLineUrl}/set/${transportId}`,
        from
      );
    },
  };
};
export default TransportServices;
