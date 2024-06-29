import { AxiosInstance } from "axios";
import { ITUsers, ITUsersForm } from "../common";
export interface ITUserServices {
  findUsers: (skip: number, take: number) => Promise<ITUsers[]>;
  findUserByUserId: (userId: string) => Promise<ITUsers>;
  createUser: (createForm: ITUsersForm) => Promise<ITUsersForm>;
  updateUser: (userId: string, createForm: ITUsersForm) => Promise<ITUsersForm>;
}

const UserServices = (axiosInstance: AxiosInstance): ITUserServices => {
  const userUrl = "/api/user";
  return {
    findUsers: async (skip, take) => {
      return await axiosInstance.get(`${userUrl}/`).then((res) => res.data);
    },
    findUserByUserId: async (userId) => {
      return await axiosInstance
        .get(`${userUrl}/${userId}`)
        .then((res) => res.data);
    },
    createUser: async (from) => {
      return await axiosInstance.post(`${userUrl}/`, from);
    },
    updateUser: async (userId, from) => {
      return await axiosInstance.patch(`${userUrl}/${userId}`, from);
    },
  };
};
export default UserServices;
