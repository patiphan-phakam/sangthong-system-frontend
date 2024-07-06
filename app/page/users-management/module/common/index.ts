import { TablePaginationConfig } from "antd";

export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: TdataModuleCreateDto | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataModule: TdataModule[];
  dataModuleCount: number;
};

export type TdataModule = {
  id: number;
  moduleId: string;
  name: string;
  description?: string;
  createAt: string;
  updateAt: string;
};

export type TdataModuleCreateDto = {
  name: string;
  description?: string;
};

export type TdataModuleUpdateDto = TdataModuleCreateDto & {
  id: Number;
  createAt: string;
  updateAt: string;
};
