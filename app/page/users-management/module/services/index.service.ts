import { AxiosInstance } from "axios";
import { TdataModule, TdataModuleCreateDto } from "../common";
import message from "antd/es/message";

export interface ITmoduleServices {
  findModules: (
    query: any,
    skip: number,
    take: number
  ) => Promise<{ data: TdataModule[]; total: number }>;
  //   findmoduleBymoduleId: (moduleId: string) => Promise<ITmodules>;
  createModule: (createForm: TdataModuleCreateDto) => Promise<TdataModule>;
  findOptionSelect: () => Promise<TdataModule[]>;
  updateModule: (
    moduleId: string,
    createForm: TdataModuleCreateDto
  ) => Promise<any>;
}

const ModuleServices = (axiosInstance: AxiosInstance): ITmoduleServices => {
  const moduleUrl = "api/module";
  return {
    findModules: async (query, skip, take) => {
      return await axiosInstance
        .get(`${moduleUrl}`, {
          params: { query: query, skip: skip, take: take },
        })
        .then((res) => res.data);
    },
    findOptionSelect: async () => {
      return await axiosInstance
        .get(`${moduleUrl}/findoptionselect`)
        .then((res) => res.data);
    },
    // findModuleBymoduleId: async (moduleId) => {
    //   return await axiosInstance
    //     .get(`${moduleUrl}/${moduleId}`)
    //     .then((res) => res.data);
    // },
    createModule: async (from) => {
      return await axiosInstance.post(`${moduleUrl}`, from);
    },
    updateModule: async (moduleId, from) => {
      return await axiosInstance.patch(`${moduleUrl}/${moduleId}`, from);
    },
  };
};
export default ModuleServices;
