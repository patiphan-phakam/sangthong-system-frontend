import { AxiosInstance } from "axios";
import { ITCustomer, ITCustomerForm } from "../common";
export interface ITCustomerervices {
  findCustomers: (
    query: object,
    skip: number,
    take: number,
    sorter: { field: string; order: "asc" | "desc" }
  ) => Promise<{ data: ITCustomer[]; total: number }>;
  findCustomerByCustomerId: (customerId: string) => Promise<ITCustomer>;
  createCustomer: (createForm: ITCustomerForm) => Promise<ITCustomer>;
  updateCustomer: (
    customerId: string,
    createForm: ITCustomerForm
  ) => Promise<ITCustomerForm>;
  resetPasswordByCustomerId: (form: {
    customername: string;
    password: string;
  }) => Promise<ITCustomer>;
  findCustomerPrice: (custPriceNo: string) => Promise<any>;
  findById: (customerId: string) => Promise<any>;
}

const CustomerServices = (axiosInstance: AxiosInstance): ITCustomerervices => {
  const customerUrl = "api/customer";
  return {
    findCustomers: async (query, skip, take, sorter) => {
      return await axiosInstance
        .get(`${customerUrl}`, {
          params: { query: query, skip: skip, take: take, sorter },
        })
        .then((res) => res.data);
    },
    findCustomerByCustomerId: async (customerId) => {
      return await axiosInstance
        .get(`${customerUrl}/${customerId}`)
        .then((res) => (res?.data ? res?.data : []));
    },
    createCustomer: async (from) => {
      return await axiosInstance
        .post(`${customerUrl}/`, from)
        .then((res) => res.data);
    },
    updateCustomer: async (customerId, from) => {
      return await axiosInstance
        .patch(`${customerUrl}/${customerId}`, from)
        .then((res) => res.data);
    },
    resetPasswordByCustomerId: async (form) => {
      return await axiosInstance
        .post(`${customerUrl}/reset-password/`, form)
        .then((res) => res.data);
    },
    findCustomerPrice: async (priceNo) => {
      return await axiosInstance
        .get(`api/customers-price/${priceNo}`)
        .then((res) => res.data);
    },
    findById: async (customerId) => {
      return await axiosInstance
        .get(`${customerUrl}/${customerId}`)
        .then((res) => res.data);
    },
  };
};
export default CustomerServices;
