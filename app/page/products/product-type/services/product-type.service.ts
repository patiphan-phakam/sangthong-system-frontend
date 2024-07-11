import { TablePaginationConfig, message } from "antd";
import { AxiosInstance } from "axios";
export interface ITUserServices {
  findAll: (
    take: number | undefined,
    skip: number | undefined,
    params: any
  ) => Promise<any>;
  create: (form: any) => Promise<any>;
  update: (proTypeNo: string, form: any) => Promise<any>;
  delete: (proTypeNo: string | undefined) => Promise<string>;
}

const ProductTypeService = (axiosinstance: AxiosInstance): ITUserServices => {
  const bascarUrl = "api/product-type";

  return {
    findAll: async (take, skip, params) => {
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
    update: async (proTypeNo, form) => {
      return await axiosinstance
        .patch(`${bascarUrl}/${proTypeNo}`, form)
        .then((res) => {
          return res.data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    delete: async (proTypeNo) => {
      return await axiosinstance
        .delete(`${bascarUrl}/${proTypeNo}`)
        .then((res) => {
          return res.data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
  };
};
export default ProductTypeService;
