import { AxiosInstance } from "axios";
import {
  TdataTransport,
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
} from "../common";
import message from "antd/es/message";

export interface ITtransportServices {
  findTransports: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TdataTransport[]; total: number }>;
  //   findtransportBytransportId: (transportId: string) => Promise<ITtransports>;
  createTransport: (
    createForm: TdataTransportCreateDto
  ) => Promise<TdataTransport>;
  // findOptionSelect: () => Promise<TdataTransport[]>;
  updateTransport: (
    transportId: string,
    createForm: TdataTransportUpdateDto
  ) => Promise<any>;
}

const TransportServices = (
  axiosInstance: AxiosInstance
): ITtransportServices => {
  const transportUrl = "api/transportation-line";
  return {
    findTransports: async (query, skip, take) => {
      console.log(query);
      return await axiosInstance
        .get(`${transportUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    // findOptionSelect: async () => {
    //   return await axiosInstance
    //     .get(`${transportUrl}/findoptionselect`)
    //     .then((res) => res.data);
    // },
    // findTransportBytransportId: async (transportId) => {
    //   return await axiosInstance
    //     .get(`${transportUrl}/${transportId}`)
    //     .then((res) => res.data);
    // },
    createTransport: async (from) => {
      return await axiosInstance.post(`${transportUrl}`, from);
    },
    updateTransport: async (transportId, from) => {
      return await axiosInstance.patch(`${transportUrl}/${transportId}`, from);
    },
  };
};
export default TransportServices;
