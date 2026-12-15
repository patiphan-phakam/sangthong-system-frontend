import { AxiosInstance } from "axios";
import {
  TDriver,
  TDriverCreateDto,
  TDriverDetail,
  TDriverDetailCreateDto,
  ITDriverLog,
} from "../../../common";

export interface IDriverServices {
  findAll: () => Promise<any[]>;
  findByTrid: (trid: string) => Promise<TDriver>;
  create: (data: any) => Promise<any>;
  updateStatus: (trid: string, status: string) => Promise<any>;
  update: (driverId: string, value: Partial<TDriverCreateDto>) => Promise<any>;
  delete: (carlendarId: string) => Promise<any>;
  findAllLog: () => Promise<any[]>;
  createLog: (data: Partial<ITDriverLog>) => Promise<any>;
  updateLog: (trid: string, status: string) => Promise<any>;
  deleteLog: (carlendarId: string) => Promise<any>;
  uploadDriverImages: (driverId: string, form: any) => Promise<any>;
  getDriverCarImages: (driverId: string) => Promise<any>;
  deleteDriverCarImage: (driverCarImageId: string) => Promise<any>;
  findByDriverCarRefuelByDriverId: (driverId: string) => Promise<any>;
  createDriverCarRefuel: (form: any) => Promise<any>;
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

const DriverServices = (axiosInstance: AxiosInstance): IDriverServices => {
  const driverUrl = "api/driver";
  const driverLogUrl = "api/driver-log";
  const driverCarImage = "api/driver-car-image";
  const driverCarRefuel = "api/driver-car-refuel";
  const driverDetailUrl = "api/driver-detail";
  const driverDetailBillImageUrl = "api/driver-detail-bill-image";
  const driverDetailPaymentImageUrl = "api/driver-detail-payment-image";
  const driverDetailReturnImageUrl = "api/driver-detail-return-image";
  return {
    findAll: async () =>
      await axiosInstance.get(`${driverUrl}`).then((res) => res.data),
    findByTrid: async (trid) =>
      await axiosInstance
        .get(`${driverUrl}/trid/${trid}`)
        .then((res) => res.data),
    create: async (data) =>
      await axiosInstance.post(`${driverUrl}`, data).then((res) => res.data),
    updateStatus: async (trId, status) => {
      return await axiosInstance
        .patch(`${driverUrl}/${trId}`, { data: { status } })
        .then((res) => res.data);
    },
    update: async (driverId, data) => {
      return await axiosInstance
        .patch(`${driverUrl}/${driverId}`, { data })
        .then((res) => res.data);
    },
    delete: async (carlendarId) =>
      await axiosInstance
        .delete(`${driverUrl}/${carlendarId}`)
        .then((res) => res.data),
    findAllLog: async () =>
      await axiosInstance.get(`${driverLogUrl}`).then((res) => res.data),
    createLog: async (data) => {
      return await axiosInstance
        .post(`${driverLogUrl}`, data)
        .then((res) => res.data);
    },
    updateLog: async (trId, data) => {
      return await axiosInstance
        .patch(`${driverLogUrl}/${trId}`, { data })
        .then((res) => res.data);
    },
    deleteLog: async (carlendarId) =>
      await axiosInstance
        .delete(`${driverLogUrl}/${carlendarId}`)
        .then((res) => res.data),

    getDriverCarImages: async (driverId) => {
      return await axiosInstance
        .get(`${driverCarImage}/driver/${driverId}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    uploadDriverImages: async (driverId, data) => {
      return await axiosInstance.post(
        `${driverCarImage}/action/${driverId}`,
        data,
        {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        }
      );
    },

    deleteDriverCarImage: async (driverCarImageId) => {
      return await axiosInstance
        .delete(`${driverCarImage}/${driverCarImageId}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    findByDriverCarRefuelByDriverId: async (driverId) => {
      return await axiosInstance
        .get(`${driverCarRefuel}/driver/${driverId}`)
        .then((res) => res.data);
    },
    createDriverCarRefuel: async (form) => {
      return await axiosInstance
        .post(`${driverCarRefuel}`, form, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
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
export default DriverServices;
