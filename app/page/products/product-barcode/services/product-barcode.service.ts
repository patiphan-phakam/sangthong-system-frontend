import { AxiosInstance } from "axios";
import { ProductBarcodeCreateInput } from "../common/product-barcode.type";

export interface TproductBarcodeService {
  create: (event: ProductBarcodeCreateInput) => Promise<any>;
  findAll: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: ProductBarcodeCreateInput[]; total: number }>;
  checkbeforeCreate: (prodId: string, barcode: string) => Promise<any>;
  update: (BarcodeId: string, event: ProductBarcodeCreateInput) => Promise<any>;
  delete: (BarcodeId: string) => Promise<any>;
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
    update: async (BarcodeId, event) => {
      return await axiosInstance
        .patch(`${productUrl}/${BarcodeId}`, event)
        .then((res) => res.data);
    },
    delete: async (BarcodeId) => {
      return await axiosInstance
        .delete(`${productUrl}/${BarcodeId}`)
        .then((res) => res.data);
    },
    findAll: async (query: any, skip: number, take: number) => {
      return await axiosInstance
        .get(`${productUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    checkbeforeCreate: async (prodId, barcode) => {
      return await axiosInstance
        .get(`${productUrl}/check-create`, {
          params: { query: { prodId, barcode } },
        })
        .then((res) => res.data);
    },
  };
};
export default ProductBarcodeServices;
