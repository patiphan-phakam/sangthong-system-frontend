import { AxiosInstance } from "axios";
import {
  TdataRole,
  TdataRoleCreateDto,
  TdataRoleCreateSubDto,
  TdataRoleUpdateDto,
} from "../common";

export interface ITroleServices {
  findRoles: (query: any, skip: number, take: number) => Promise<TdataRole[]>;
  findRolesById: (roleId: string | null) => Promise<TdataRole>;
  createRole: (createForm: TdataRoleUpdateDto) => Promise<TdataRole>;
  createRoleSub: (createForm: TdataRoleCreateSubDto) => Promise<TdataRole>;
  updateRole: (roleId: string, createForm: TdataRoleCreateDto) => Promise<any>;
}

const RoleServices = (axiosInstance: AxiosInstance): ITroleServices => {
  const roleUrl = "api/role";
  return {
    findRoles: async (query, skip, take) => {
      return await axiosInstance
        .get(`${roleUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    findRolesById: async (roleId) => {
      return await axiosInstance
        .get(`${roleUrl}/${roleId}`)
        .then((res) => res.data);
    },
    createRole: async (from) => {
      return await axiosInstance.post(`${roleUrl}`, from);
    },
    createRoleSub: async (from) => {
      return await axiosInstance.post(`${roleUrl}/sub`, from);
    },
    updateRole: async (roleId, from) => {
      return await axiosInstance.patch(`${roleUrl}/${roleId}`, from);
    },
  };
};
export default RoleServices;
