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
  findAllCar: () => Promise<ITypeCar[]>;
  findCarOptions: () => Promise<ITypeCar[]>;
  create: (form: InForm) => Promise<InForm>;
  update: (carId: string, form: InForm) => Promise<InForm>;
  delete: (carId: string | undefined) => Promise<string>;
  deleteImage: (ImagecarId: string | undefined) => Promise<string>;
  uploadImageFiles: (
    carId: string | undefined,
    imageForm: IDocument
  ) => Promise<RcFile>;
  getCarImageByUserId: (carId: string) => Promise<any>;
}

const CarManagementService = (axiosinstance: AxiosInstance): ITUserServices => {
  const bascarUrl = "api/car";
  const baesUrlCarImages = "api/car-image";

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
    deleteImage: async (ImagecarId) => {
      return await axiosinstance
        .delete(`${baesUrlCarImages}/${ImagecarId}`)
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
          `${bascarUrl}/upload-image/${carId}`
        );
        return response.data;
      } catch (err) {
        console.log(err);
      }
    },
  };
};
export default CarManagementService;
