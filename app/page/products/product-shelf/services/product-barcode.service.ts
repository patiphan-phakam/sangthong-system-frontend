import { AxiosInstance } from "axios";
import { ProductShelfCreateInput } from "../common/product-barcode.type";

export interface TProductShelfService {
  create: (event: ProductShelfCreateInput) => Promise<any>;
  checkbeforeCreate: (proId: string, shelfId: string) => Promise<any>;
  findAll: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: ProductShelfCreateInput[]; total: number }>;
  update: (id: string, event: ProductShelfCreateInput) => Promise<any>;
  delete: (id: string) => Promise<any>;
}

const ProductShelfServices = (
  axiosInstance: AxiosInstance
): TProductShelfService => {
  const productUrl = "api/shelf-product";
  return {
    create: async (event) => {
      return await axiosInstance
        .post(`${productUrl}`, event)
        .then((res) => res.data);
    },
    findAll: async (query: any, skip: number, take: number) => {
      return await axiosInstance
        .get(`${productUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    delete: async (id) => {
      return await axiosInstance
        .delete(`${productUrl}/${id}`)
        .then((res) => res.data);
    },
    checkbeforeCreate: async (proId, shelfId) => {
      return await axiosInstance
        .get(`${productUrl}/check-create`, {
          params: { query: { proId, shelfId } },
        })
        .then((res) => res.data);
    },
    update: async (event) => {
      return await axiosInstance
        .post(`${productUrl}`, event)
        .then((res) => res.data);
    },
  };
};
export default ProductShelfServices;
