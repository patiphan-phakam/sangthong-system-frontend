import { AxiosInstance } from "axios";
import {
  ITCustomer,
  ITFrameForm,
  ITTransport,
  TdataTransport,
  TdataTransportCreateDto,
  TdataTransportUpdateDto,
  TFrameCarImage,
  TFrameDetail,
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
  createFrameDetail: (createForm: any) => Promise<any>;
  createFrameDetailAll: (frameId: string, bills: TransferProps["targetKeys"]) => Promise<any>;
  uploadCarImage: (frameId: string, form: any) => Promise<any>;
  findFrameBillImage: (query: object) => Promise<any>;
  uploadFrameBillImages: (
    frameId: string,
    billId: string,
    form: any
  ) => Promise<any>;
  deleteFrameBillImages: (bciId: string) => Promise<any>;
}

const FrameServices = (axiosInstance: AxiosInstance): ITFrameServices => {
  const frameUrl = "api/frame";
  const frameDetail = "api/frame-detail";
  const frameCarImagesUrl = "api/frame-car-images";
  const frameBillImagesUrl = "api/frame-bill-images";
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
    create: async (createForm) => {
      return await axiosInstance
        .post(`${frameUrl}`, createForm)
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
    deleteFrameBillImages: async (bciId: string) => {
      return await axiosInstance
        .delete(`${frameBillImagesUrl}/${bciId}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
  };
};
export default FrameServices;
