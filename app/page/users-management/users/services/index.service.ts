import { AxiosInstance } from "axios";
export interface ITUserServices {
  findUsers: (skip: number, take: number) => Promise<any[]>;
  createUser: (createForm: any) => Promise<any>;
}

const UserServices = (axiosInstance: AxiosInstance): ITUserServices => {
  const userUrl = "/api/user";
  return {
    findUsers: async (skip, take) => {
      return await axiosInstance.get(`${userUrl}/`).then((res) => res.data);
    },
    createUser: async (from) => {
      return await axiosInstance.post(`${userUrl}/`, from);
    },
  };
};
export default UserServices;
