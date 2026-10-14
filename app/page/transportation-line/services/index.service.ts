import { AxiosInstance } from "axios";
import {
  ITCustomer,
  ITTransport,
  TdataTransport,
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
} from "../common";
import dayjs from "dayjs";
import { TBillsTranfer } from "../../frame/common";

export interface ITtransportServices {
  findTransports: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TdataTransport[]; total: number }>;
  findTransportsOptions: () => Promise<TdataTransport[]>;
  findTransportsByTptlId: (tptlId: string) => Promise<TdataTransport>;
  findTransportsLineByTptlId: (
    tptlId: string
  ) => Promise<{ data: ITTransport[]; total: number }>;
  findListBillByTptlId: (
    tptlId: string,
    date: string | dayjs.Dayjs[],
    deliveryType?: string[],
    pagination?: { take: number; skip: number }
  ) => Promise<any>;
  findCustomerList: () => Promise<ITCustomer[]>;
  //   findtransportBytransportId: (transportId: string) => Promise<ITtransports>;
  createTransport: (
    createForm: TdataTransportCreateDto
  ) => Promise<TdataTransport>;
  updateTransport: (
    transportId: string,
    createForm: TdataTransportUpdateDto
  ) => Promise<any>;
  deleteTransport: (transportId: string) => Promise<any>;
  setTranspotLine: (tptlId: string, form: any[]) => Promise<any>;
  findListBillByBillId: (billId: string) => Promise<any>;
}

const TransportServices = (
  axiosInstance: AxiosInstance
): ITtransportServices => {
  const transportUrl = "api/transportation-line";
  const customerUrl = "api/customer";
  const transportationLineUrl = "api/transportation-line-customer";
  return {
    findTransports: async (query, skip, take) => {
      return await axiosInstance
        .get(`${transportUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    findTransportsOptions: async () => {
      return await axiosInstance
        .get(`${transportUrl}/options`)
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
          params: { query: { tptlId: tptlId }, skip: 0, take: 4000 },
        })
        .then((res) => res.data);
    },
    findListBillByTptlId: async (tptlId, date, deliveryType, pagination) => {
      // ส่ง pagination มา = backend คืน { data, total }, ไม่ส่ง = คืนทั้งหมดเป็น array
      const params = { date: date, deliveryType: deliveryType, ...pagination };
      return await axiosInstance
        .get(`${transportationLineUrl}/listbill/${tptlId}`, {
          params,
        })
        .then((res) => res.data);
    },
    findCustomerList: async () => {
      return await axiosInstance
        .get(`${customerUrl}/find-list`)
        .then((res) => res.data);
    },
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
    deleteTransport: async (transportId) => {
      return await axiosInstance.delete(`${transportUrl}/${transportId}`);
    },
    setTranspotLine: async (transportId, from) => {
      return await axiosInstance.post(
        `${transportationLineUrl}/set/${transportId}`,
        from
      );
    },
    findListBillByBillId: async (billId) => {
      return await axiosInstance
        .get(`${transportationLineUrl}/listbillBybillId/${billId}`)
        .then((res) => res.data);
    },
  };
};
export default TransportServices;
