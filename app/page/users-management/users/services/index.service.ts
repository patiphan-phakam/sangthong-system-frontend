import { AxiosInstance } from "axios";
import { ITUsers, ITUsersForm } from "../common";
import { error } from "console";
import { message } from "antd";
export interface ITUserServices {
  findUsers: (
    query: object,
    skip: number,
    take: number
  ) => Promise<{ data: ITUsers[]; total: number }>;
  findAllUser: () => Promise<[]>;
  findUserByUserId: (userId: string) => Promise<ITUsers>;
  AssignRole: (userId: string, roleId: string) => Promise<ITUsers>;
  createUser: (createForm: ITUsersForm) => Promise<ITUsers>;
  updateUser: (userId: string, createForm: ITUsersForm) => Promise<ITUsersForm>;
  findRoleByUserId: (userId: string) => Promise<
    {
      id: number;
      createAt: string;
      updateAt: string;
      roleId: string;
      userId: string;
    }[]
  >;
  resetPasswordByUserId: (form: {
    username: string;
    password: string;
  }) => Promise<ITUsers>;
  uploadImageFiles: (userId: string, imageForm: any) => Promise<any>;
  getUserImageByUserId: (userId: string) => Promise<any>;
}

const UserServices = (axiosInstance: AxiosInstance): ITUserServices => {
  const userUrl = "api/user";
  const authUrl = "api/auth";
  return {
    findUsers: async (query, skip, take) => {
      return await axiosInstance
        .get(`${userUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    findAllUser: async () => {
      return await axiosInstance
        .get(`${userUrl}/options`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
    findUserByUserId: async (userId) => {
      return await axiosInstance
        .get(`${userUrl}/${userId}`)
        .then((res) => res.data);
    },
    AssignRole: async (userId, roleId) => {
      return await axiosInstance
        .patch(`${userUrl}/${userId}/assignrole`, roleId)
        .then((res) => res.data);
    },
    findRoleByUserId: async (userId) => {
      return await axiosInstance
        .get(`${userUrl}/roleByUserId/${userId}`)
        .then((res) => res.data);
    },
    createUser: async (from) => {
      return await axiosInstance
        .post(`${userUrl}/`, from)
        .then((res) => res.data);
    },
    updateUser: async (userId, from) => {
      return await axiosInstance
        .patch(`${userUrl}/${userId}`, from)
        .then((res) => res.data);
    },
    resetPasswordByUserId: async (form) => {
      return await axiosInstance
        .post(`${authUrl}/reset-password/`, form)
        .then((res) => res.data);
    },
    uploadImageFiles: async (userId, imageForm) => {
      console.log(imageForm);
      return await axiosInstance
        .post(`${userUrl}/upload-image/${userId}`, imageForm, {
          headers: {
            "Content-Type": " multipart/form-data",
          },
        })
        .then((res) => res.data);
    },
    getUserImageByUserId: async (userId) => {
      return await axiosInstance
        .get(`${userUrl}/upload-image/${userId}`, {
          responseType: "blob",
        })
        .then((res) => (res.data ? res.data : undefined))
        .catch((error) => undefined);
    },
  };
};
export default UserServices;
