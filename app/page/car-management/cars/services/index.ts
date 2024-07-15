import { message } from "antd";
import { AxiosInstance } from "axios";
import { IDocument, ITypeCar, ITypeRes, InForm } from "../common";
import { RcFile } from "antd/es/upload";
export interface ITUserServices {
  findAll: (
    take: number | undefined,
    skip: number | undefined,
    params: InForm
  ) => Promise<ITypeRes>;
  create: (form: InForm) => Promise<InForm>;
  update: (carId: string, form: InForm) => Promise<InForm>;
  delete: (carId: string | undefined) => Promise<string>;
  uploadImageFiles: (
    carId: string | undefined,
    imageForm: IDocument
  ) => Promise<RcFile>;
  getUserImageByUserId: (carId: string) => Promise<any>;
}

const CarManagementService = (axiosinstance: AxiosInstance): ITUserServices => {
  const bascarUrl = "api/car";

  return {
    findAll: async (take, skip, params) => {
      console.log(params);

      const condition = {
        take: take,
        skip: skip,
        params: params,
      };
      return await axiosinstance
        .get(`${bascarUrl}`, { params: condition })
        .then((res) => {
          return res.data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    create: async (form) => {
      return await axiosinstance
        .post(`${bascarUrl}`, form)
        .then((res) => {
          return res.data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    update: async (carId, form) => {
      return await axiosinstance
        .patch(`${bascarUrl}/${carId}`, form)
        .then((res) => {
          return res.data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    delete: async (carId) => {
      return await axiosinstance
        .delete(`${bascarUrl}/${carId}`)
        .then((res) => {
          return res.data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    uploadImageFiles: async (carId, imageForm) => {
      console.log(imageForm);
      return await axiosinstance
        .post(`${bascarUrl}/upload-image/${carId}`, imageForm, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then((res) => res.data);
    },
    getUserImageByUserId: async (carId) => {
      return await axiosinstance
        .get(`${bascarUrl}/upload-image/${carId}`, {
          responseType: "blob",
        })
        .then((res) => (res.data ? res.data : undefined))
        .catch((error) => undefined);
    },
  };
};
export default CarManagementService;
