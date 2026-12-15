import { AxiosInstance } from "axios";
import { ProductShelfCreateInput } from "../common/product-barcode.type";
import { TproductData } from "../../product/common";

export interface TProductShelfService {
  findAll: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TproductData[]; total: number }>;
}

const ProductShelfServices = (
  axiosInstance: AxiosInstance
): TProductShelfService => {
  const productUrl = "api/product";
  return {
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
