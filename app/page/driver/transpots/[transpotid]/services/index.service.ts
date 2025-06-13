import { AxiosInstance } from "axios";
import { TDriver, TDriverCreateDto } from "../../../common";

export interface IDriverServices {
  findAll: () => Promise<any[]>;
  findByTrid: (trid: string) => Promise<TDriver>;
  create: (data: any) => Promise<any>;
  updateStatus: (trid: string, status: string) => Promise<any>;
  update: (driverId: string, value: Partial<TDriverCreateDto>) => Promise<any>;
  delete: (carlendarId: string) => Promise<any>;
  findAllLog: () => Promise<any[]>;
  createLog: (data: any) => Promise<any>;
  updateLog: (trid: string, status: string) => Promise<any>;
  deleteLog: (carlendarId: string) => Promise<any>;
  uploadDriverImages: (driverId: string, form: any) => Promise<any>;
  getDriverCarImages: (driverId: string) => Promise<any>;
  deleteDriverCarImage: (driverCarImageId: string) => Promise<any>;
}

const DriverServices = (axiosInstance: AxiosInstance): IDriverServices => {
  const driverUrl = "api/driver";
  const driverLogUrl = "api/driver-log";
  const driverCarImage = "api/driver-car-image";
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
    uploadDriverImages: async (driverId, data) => {
      return await axiosInstance
        .post(`${driverCarImage}/upload/${driverId}`, data, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    getDriverCarImages: async (driverId) => {
      return await axiosInstance
        .get(`${driverCarImage}/driver/${driverId}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
    deleteDriverCarImage: async (driverCarImageId) => {
      return await axiosInstance
        .delete(`${driverCarImage}/${driverCarImageId}`)
        .then(({ data }) => data)
        .catch(({ err }) => err);
    },
  };
};
export default DriverServices;
