import { message } from "antd";
import { AxiosInstance } from "axios";
import { RcFile } from "antd/es/upload";
import { InForm, ITypeRes } from "../common";
export interface ITUserServices {
  findAll: (
    take: number | undefined,
    skip: number | undefined,
    params: InForm
  ) => Promise<ITypeRes>;
  findAllCarActivity: () => Promise<[]>;
  findFirst: (acId: string) => Promise<string>;
  create: (form: InForm) => Promise<InForm>;
  update: (acId: string, form: InForm) => Promise<InForm>;
  delete: (acId: string | undefined) => Promise<string>;
}

const CarActivityService = (axiosinstance: AxiosInstance): ITUserServices => {
  const bascaractivityUrl = "api/car-activity";

  return {
    findAll: async (take, skip, params) => {
      const condition = {
        take: take,
        skip: skip,
        params: params,
      };
      return await axiosinstance
        .get(`${bascaractivityUrl}`, { params: condition })
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    findAllCarActivity: async () => {
      return await axiosinstance
        .get(`${bascaractivityUrl}/options`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    findFirst: async (acId) => {
      return await axiosinstance
        .get(`${bascaractivityUrl}/${acId}`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    create: async (form) => {
      return await axiosinstance
        .post(`${bascaractivityUrl}`, form)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    update: async (acId, form) => {
      return await axiosinstance
        .patch(`${bascaractivityUrl}/${acId}`, form)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    delete: async (acId) => {
      return await axiosinstance
        .delete(`${bascaractivityUrl}/${acId}`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
  };
};
export default CarActivityService;
