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
  driverDetailFindByDriverDetailId: (
    driverDetailId: string
  ) => Promise<TDriverDetail>;
  driverDetailCreateMany: (
    data: TDriverDetailCreateDto[]
  ) => Promise<TDriverDetail>;
  driverDetailUpdate: (
    driverDetailId: string,
    data: Partial<TDriverDetailCreateDto>
  ) => Promise<TDriverDetail>;
  uploadDriverDetailBillImage: (
    driverDetaillId: string,
    form: any
  ) => Promise<any>;
  uploadDriverDetailBillSignature: (
    driverDetaillId: string,
    form: any
  ) => Promise<any>;
  uploadDriverDetailPaymentImage: (
    driverDetaillId: string,
    form: any
  ) => Promise<any>;
  uploadDriverDetailReturnImage: (
    driverDetaillId: string,
    form: any
  ) => Promise<any>;
  deleteDriverDetailBillImage: (id: string) => Promise<any>;
  deleteDriverDetailPaymentImage: (id: string) => Promise<any>;
  deleteDriverDetailReturnImage: (id: string) => Promise<any>;
}
const FrameServices = (axiosInstance: AxiosInstance): ITDriverServices => {
  const driverUrl = "api/driver";
  const driverDetailUrl = "api/driver-detail";
  const driverDetailBillImageUrl = "api/driver-detail-bill-image";
  const driverDetailPaymentImageUrl = "api/driver-detail-payment-image";
  const driverDetailReturnImageUrl = "api/driver-detail-return-image";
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
    driverDetailFindByDriverDetailId: async (driverDetailId) => {
      return await axiosInstance
        .get(`${driverDetailUrl}/${driverDetailId}`)
        .then((res) => res.data);
    },
    driverDetailCreateMany: async (data) => {
      return await axiosInstance
        .post(`${driverDetailUrl}/many`, data)
        .then((res) => res.data);
    },
    driverDetailUpdate: async (driverDetailId, data) => {
      return await axiosInstance
        .patch(`${driverDetailUrl}/${driverDetailId}`, data)
        .then((res) => res.data);
    },
    uploadDriverDetailBillImage: async (driverDetaillId, data) => {
      return await axiosInstance
        .post(`${driverDetailBillImageUrl}/upload/${driverDetaillId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    uploadDriverDetailBillSignature: async (driverDetaillId, data) => {
      return await axiosInstance
        .post(`${driverDetailUrl}/upload-signature/${driverDetaillId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    uploadDriverDetailPaymentImage: async (driverDetaillId, data) => {
      return await axiosInstance
        .post(
          `${driverDetailPaymentImageUrl}/upload/${driverDetaillId}`,
          data,
          {
            headers: {
              "Content-Type": " multipart/form-data",
            },
          }
        )
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    uploadDriverDetailReturnImage: async (driverDetaillId, data) => {
      return await axiosInstance
        .post(`${driverDetailReturnImageUrl}/upload/${driverDetaillId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    deleteDriverDetailBillImage: async (id) => {
      return await axiosInstance
        .delete(`${driverDetailBillImageUrl}/${id}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    deleteDriverDetailPaymentImage: async (id) => {
      return await axiosInstance
        .delete(`${driverDetailPaymentImageUrl}/${id}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    deleteDriverDetailReturnImage: async (id) => {
      return await axiosInstance
        .delete(`${driverDetailReturnImageUrl}/${id}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
  };
};
export default FrameServices;
