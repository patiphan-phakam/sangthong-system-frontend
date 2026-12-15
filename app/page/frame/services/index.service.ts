import { AxiosInstance } from "axios";
import {
  FrameLogCreateManyInput,
  ITCustomer,
  ITFrameForm,
  ITTransport,
  TdataTransport,
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
  TFrameCarImage,
  TFrameDetail,
  TransportationRouteCreateInput,
  TransportationRouteDetailCreateManyInput,
  TransportationRouteListCheck,
  TransportationRouteListCheckDetail,
} from "../common";
import message from "antd/es/message";
import { TdataBill } from "../../bill/common";
import { TransferProps } from "antd";

export interface ITFrameServices {
  findFrameAll: (take: number, skip: number, params: any) => Promise<any>;
  findFrameByFramelId: (frameId: string) => Promise<ITFrameForm>;
  findFrameDetail: (frameId: string) => Promise<TFrameDetail[]>;
  findFrameCarImagesByFramelId: (frameId: string) => Promise<TFrameCarImage[]>;
  create: (createForm: ITFrameForm) => Promise<ITFrameForm>;
  update: (frameId: string, updateFram: ITFrameForm) => Promise<ITFrameForm>;
  deleteFrame: (frameId: string) => Promise<any>;
  createFrameLog: (data: FrameLogCreateManyInput) => Promise<any>;
  createFrameDetail: (createForm: any) => Promise<any>;
  createFrameDetailAll: (
    frameId: string,
    bills: {
      billId: string;
      cusIdMembersoft: string;
    }[]
  ) => Promise<any>;
  updateLevelFrameDetail: (
    data: { id: number; level: number }[]
  ) => Promise<any>;
  uploadCarImage: (frameId: string, form: any) => Promise<any>;
  findFrameBillImage: (query: object) => Promise<any>;
  findFrameBillImageByBillFrameId: (
    FrameId: string,
    BillId: string
  ) => Promise<any>;
  uploadFrameBillImages: (
    frameId: string,
    billId: string,
    form: any
  ) => Promise<any>;
  uploadFrameTrIdImages: (trId: string, form: any) => Promise<any>;
  deleteFrameBillImages: (bciId: string) => Promise<any>;
  transportationRouteListCheck: (
    take: number,
    skip: number,
    params: any
  ) => Promise<{ data: TransportationRouteListCheck[]; total: number }>;
  transportationRouteFindFirst: (trId: string) => Promise<any>;
  transportationRouteOptions: () => Promise<TransportationRouteListCheck[]>;
  transportationRouteListFromDriver: (
    take: number,
    skip: number,
    params: any
  ) => Promise<{ data: TransportationRouteListCheck[]; total: number }>;
  transportationRouteCreateArgs: (
    data: TransportationRouteCreateInput
  ) => Promise<any>;
  transportationRouteUpdate: (
    trId: string,
    data: TransportationRouteCreateInput
  ) => Promise<any>;
  transportationRouteUpdateArgs: (
    trId: string,
    data: TransportationRouteCreateInput
  ) => Promise<any>;
  transportationRouteDetailCreateManyInput: (
    data: TransportationRouteDetailCreateManyInput[]
  ) => Promise<{ count: number }>;
  transportationRouteDetailListCheckDetailById: (
    trId: string,
    take: number,
    skip: number,
    checkType: string
  ) => Promise<{
    data: TransportationRouteListCheckDetail[];
    total: { count: number }[];
  }>;
  transportationRouteDetailfindCusByMembersoft: (
    cusIdMembersoft: string,
    frameId: string
  ) => Promise<
    {
      cusIdMembersoft: string;
      billId: string;
      cusName: string;
      numberCrates: string;
    }[]
  >;
  transportationRouteStoreListCheckDetailById: (
    trId: string
  ) => Promise<TransportationRouteListCheckDetail[]>;
  updateListCheck: (
    frameId: string,
    cusIdMembersoft: string,
    data: {
      checkStatus: string | null;
      rowpri: string | null;
      rowsec: string | null;
      rowThree: string | null;
      rowFour: string | null;
      rowFive: string | null;
      readStatus: string | null;
    }
  ) => Promise<any>;
  updateReadCheck: (
    frameId: string,
    cusIdMembersoft: string,
    data: {
      readStatus: string | null;
    }
  ) => Promise<any>;
  updateFramDetail: (
    frameId: string,
    billId: string,
    data: {
      remark: string | null;
    }
  ) => Promise<any>;
}

const FrameServices = (axiosInstance: AxiosInstance): ITFrameServices => {
  const frameUrl = "api/frame";
  const frameLogUrl = "api/frame-log";
  const frameDetail = "api/frame-detail";
  const frameCarImagesUrl = "api/frame-car-images";
  const frameBillImagesUrl = "api/frame-bill-images";
  const transportationImagesUrl = "api/transportation-route-car-images";
  const transportationRouteUrl = "api/transportation-route";
  const transportationRouteDetailUrl = "api/transportation-route-detail";
  return {
    findFrameAll: async (take, skip, params) => {
      return await axiosInstance
        .get(`${frameUrl}`, { params: { take, skip, query: params } })
        .then((res) => res.data);
    },
    findFrameByFramelId: async (frameId) => {
      return await axiosInstance
        .get(`${frameUrl}/${frameId}`)
        .then((res) => res.data);
    },
    create: async (createForm) => {
      return await axiosInstance
        .post(`${frameUrl}`, createForm)
        .then((res) => res.data);
    },
    update: async (frameId, updateFram) => {
      return await axiosInstance
        .patch(`${frameUrl}/${frameId}`, updateFram)
        .then((res) => res.data);
    },
    deleteFrame: async (frameId) => {
      return await axiosInstance
        .delete(`${frameUrl}/${frameId}`)
        .then((res) => res.data);
    },
    createFrameLog: async (updateFram) => {
      return await axiosInstance
        .post(`${frameLogUrl}`, updateFram)
        .then((res) => res.data);
    },
    findFrameDetail: async (frameId) => {
      return await axiosInstance
        .get(`${frameDetail}/frame/${frameId}`)
        .then((res) => res.data);
    },
    findFrameCarImagesByFramelId: async (frameId) => {
      return await axiosInstance
        .get(`${frameCarImagesUrl}/frame/${frameId}`)
        .then((res) => res.data);
    },
    createFrameDetail: async (createForm) => {
      return await axiosInstance
        .post(`${frameDetail}`, createForm)
        .then((res) => res.data);
    },
    createFrameDetailAll: async (frameId, bills) => {
      return await axiosInstance
        .post(`${frameDetail}/createMany/${frameId}`, bills)
        .then((res) => res.data);
    },
    updateLevelFrameDetail: async (data) => {
      return await axiosInstance
        .patch(`${frameDetail}/level`, data)
        .then((res) => res.data);
    },
    uploadCarImage: async (frameId, data) => {
      return await axiosInstance
        .post(`${frameCarImagesUrl}/upload/${frameId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then((res) => res.data);
    },
    findFrameBillImage: async (query) => {
      return await axiosInstance
        .get(`${frameBillImagesUrl}/`, { params: { query } })
        .then((res) => res.data)
        .catch(({ err }) => err);
    },
    findFrameBillImageByBillFrameId: async (frameId, billId) => {
      return await axiosInstance
        .get(`${frameBillImagesUrl}/${frameId}/${billId}`)
        .then((res) => res.data)
        .catch(({ err }) => err);
    },
    uploadFrameBillImages: async (frameId, billId, data) => {
      return await axiosInstance
        .post(`${frameBillImagesUrl}/upload/${frameId}/${billId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    uploadFrameTrIdImages: async (trId, data) => {
      return await axiosInstance
        .post(`${transportationImagesUrl}/upload/${trId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    deleteFrameBillImages: async (bciId: string) => {
      return await axiosInstance
        .delete(`${frameBillImagesUrl}/${bciId}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteFindFirst: async (trId) => {
      return await axiosInstance
        .get(`${transportationRouteUrl}/${trId}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteListCheck: async (take, skip, params) => {
      return await axiosInstance
        .get(`${transportationRouteUrl}/findlistcheck`, {
          params: { take, skip, query: params },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteOptions: async () => {
      return await axiosInstance
        .get(`${transportationRouteUrl}/find-options`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteListFromDriver: async (take, skip, params) => {
      return await axiosInstance
        .get(`${transportationRouteUrl}/find-list-from-driver`, {
          params: { take, skip, query: params },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteCreateArgs: async (data) => {
      return await axiosInstance
        .post(`${transportationRouteUrl}`, { data })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteUpdate: async (trId, data) => {
      return await axiosInstance
        .patch(`${transportationRouteUrl}/${trId}`, data)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteUpdateArgs: async (trId, data) => {
      return await axiosInstance
        .patch(`${transportationRouteUrl}/many/${trId}`, data)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteDetailCreateManyInput: async (data) => {
      return await axiosInstance
        .post(`${transportationRouteDetailUrl}/many`, { data })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteDetailListCheckDetailById: async (
      trId,
      take,
      skip,
      checkType
    ) => {
      return await axiosInstance
        .get(
          `${transportationRouteDetailUrl}/findListCheckDetailById/${trId}`,
          {
            params: { take, skip, checkType },
          }
        )
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteDetailfindCusByMembersoft: async (
      cusIdMembersoft,
      frameId
    ) => {
      return await axiosInstance
        .get(
          `${transportationRouteDetailUrl}/findCusByMembersoft/${cusIdMembersoft}/${frameId}`
        )
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    transportationRouteStoreListCheckDetailById: async (trId) => {
      return await axiosInstance
        .get(
          `${transportationRouteDetailUrl}/find-store-list-check-by-id/${trId}`
        )
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    updateListCheck: async (frameId, cusIdMembersoft, data) => {
      return await axiosInstance
        .patch(`${frameDetail}/${frameId}/${cusIdMembersoft}`, data)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    updateReadCheck: async (frameId, cusIdMembersoft, data) => {
      return await axiosInstance
        .patch(`${frameDetail}/read-check/${frameId}/${cusIdMembersoft}`, data)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    updateFramDetail: async (frameId, billId, data) => {
      return await axiosInstance
        .patch(`${frameDetail}/${frameId}/${billId}`, data)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
  };
};
export default FrameServices;
