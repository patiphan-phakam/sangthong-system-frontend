import { AxiosInstance } from "axios";
import { ProductBarcodeCreateInput } from "../common/product-barcode.type";

export interface TproductBarcodeService {
  create: (event: ProductBarcodeCreateInput) => Promise<any>;
  findAll: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: ProductBarcodeCreateInput[]; total: number }>;
}

const ProductBarcodeServices = (
  axiosInstance: AxiosInstance
): TproductBarcodeService => {
  const productUrl = "api/product-barcode";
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
export default ProductBarcodeServices;
