import { AxiosInstance } from "axios";
import { IProductUnit } from "../types";

export interface TProductUnitService {
  create: (event: IProductUnit) => Promise<any>;
  findByProId: (proId: string) => Promise<IProductUnit[]>;
  update: (id: string, event: IProductUnit) => Promise<any>;
  delete: (id: string) => Promise<any>;
}

const ProductUnitServices = (
  axiosInstance: AxiosInstance
): TProductUnitService => {
  const productUrl = "api/product-unit";
  return {
    create: async (event) => {
      return await axiosInstance
        .post(`${productUrl}`, event)
        .then((res) => res.data);
    },
    findByProId: async (proId) => {
      return await axiosInstance
        .get(`${productUrl}/products/${proId}`)
        .then((res) => res.data);
    },
    delete: async (id) => {
      return await axiosInstance
        .delete(`${productUrl}/${id}`)
        .then((res) => res.data);
    },
    update: async (event, id) => {
      return await axiosInstance
        .post(`${productUrl}/${id}`, event)
        .then((res) => res.data);
    },
  };
};
export default ProductUnitServices;
