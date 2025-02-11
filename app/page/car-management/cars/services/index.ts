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
  findCarActivityLogManageByCarId: (id: number, carId: string) => Promise<any>;
  findAllCar: () => Promise<[]>;
  findCarOptions: () => Promise<ITypeCar[]>;
  create: (form: InForm) => Promise<InForm>;
  update: (carId: string, form: InForm) => Promise<InForm>;
  delete: (carId: string | undefined) => Promise<string>;
  uploadImageFiles: (
    carId: string | undefined,
    imageForm: IDocument
  ) => Promise<RcFile>;
  getCarImageByUserId: (carId: string) => Promise<any>;
  getCarImageAnyByUserId: (carId: string, level: string) => Promise<any>;
}

const CarManagementService = (axiosinstance: AxiosInstance): ITUserServices => {
  const bascarUrl = "api/car";

  return {
    findAll: async (take, skip, params) => {
      const condition = {
        take: take,
        skip: skip,
        params: params,
      };
      return await axiosinstance
        .get(`${bascarUrl}`, { params: condition })
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    findCarActivityLogManageByCarId: async (id, carId) => {
      return await axiosinstance
        .get(`${bascarUrl}/find-car-activity/${carId}/${id}`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    findCarOptions: async () => {
      return await axiosinstance
        .get(`${bascarUrl}/options-select-car`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    findAllCar: async () => {
      return await axiosinstance
        .get(`${bascarUrl}/options`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    create: async (form) => {
      return await axiosinstance
        .post(`${bascarUrl}`, form)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    update: async (carId, form) => {
      return await axiosinstance
        .patch(`${bascarUrl}/${carId}`, form)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    delete: async (carId) => {
      return await axiosinstance
        .delete(`${bascarUrl}/${carId}`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    uploadImageFiles: async (carId, imageForm) => {
      return await axiosinstance
        .post(`${bascarUrl}/upload-image/${carId}`, imageForm, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then(({ data }) => data);
    },
    getCarImageByUserId: async (carId) => {
      try {
        const response = await axiosinstance.get(
          `${bascarUrl}/upload-image/${carId}`,
          {
            responseType: "blob",
          }
        );
        const text = await response.data.text();
        return JSON.parse(text).length > 0 ? response.data : [];
      } catch {
        return [];
      }
    },
    getCarImageAnyByUserId: async (carId, level) => {
      try {
        const response = await axiosinstance.get(
          `${bascarUrl}/upload-image-any/${carId}/${level}`,
          {
            responseType: "blob",
          }
        );
        const text = await response.data.text();
        return JSON.parse(text).length > 0 ? response.data : [];
      } catch {
        return [];
      }
      // return
      //   .then(({ data }) => data)
      //   .catch((error) => error);
    },
  };
};
export default CarManagementService;
