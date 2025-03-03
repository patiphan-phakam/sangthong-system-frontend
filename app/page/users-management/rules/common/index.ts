import { TablePaginationConfig } from "antd";

export type TdataRoleCreateDto = {
  roleName: string;
  description?: string | null;
};

export type TdataRoleCreateSubDto = {
  roleName: string;
  description?: string | null;
  parentRoleId: string;
};

export type TdataRoleEditSubDto = {
  roleId: string;
  moduleId: string;
};

export type TdataRoleUpdateDto = {
  id: number;
  roleId: string;
  parent: string[];
  parentRoleId: string | null;
  createAt: string;
  updateAt: string;
};

export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: TdataRoleCreateDto | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataRole: TdataRole[];
  dataRoleCount: number;
  roleSelect: string | null;
  treeData: { key: any; title: any; children: any }[];
};

export type TdataRole = {
  id: number;
  roleId: string;
  roleName: string;
  description?: string;
  parent: string[];
  parentRoleId: string | null;
  createAt: string;
  updateAt: string;
  roleMapModule: { moduleId: string }[];
};
