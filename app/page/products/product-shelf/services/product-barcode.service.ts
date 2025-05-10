import { AxiosInstance } from "axios";
import { ProductShelfCreateInput } from "../common/product-barcode.type";

export interface TProductShelfService {
  create: (event: ProductShelfCreateInput) => Promise<any>;
  findAll: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: ProductShelfCreateInput[]; total: number }>;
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
  };
};
export default ProductShelfServices;
