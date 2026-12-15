import { AxiosInstance } from "axios";
import { TproductCreateDto, TproductData, TproductUpdateDto } from "../common";

export interface ITproductervices {
  findProduct: (
    query: any,
    take: number,
    skip: number
  ) => Promise<{ data: TproductData[]; total: number }>;
  createProduct: (
    createForm: TproductCreateDto
  ) => Promise<{ data: TproductData }>;
  updateProduct: (
    productId: string,
    createForm: TproductUpdateDto
  ) => Promise<any>;
  deleteProduct: (proId: string) => Promise<any>;
}

const ProductServices = (axiosInstance: AxiosInstance): ITproductervices => {
  const productUrl = "api/product";
  return {
    findProduct: async (query, take, skip) => {
      return await axiosInstance
        .get(`${productUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    createProduct: async (from) => {
      return await axiosInstance.post(`${productUrl}`, from);
    },
    updateProduct: async (productId, from) => {
      return await axiosInstance.patch(`${productUrl}/${productId}`, from);
    },
    deleteProduct: async (proId) => {
      return await axiosInstance.delete(`${productUrl}/${proId}`);
    },
  };
};
export default ProductServices;
