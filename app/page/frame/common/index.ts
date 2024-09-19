import { TablePaginationConfig } from "antd";

export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: TdataTransportCreateDto | {};
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataTransport: TdataTransport[];
  dataTransportCount: number;
};

export type TdataTransport = {
  id: number;
  tptlId: string;
  name: string;
  level: number;

  createdAt?: Date;
  updatedAt?: Date;
};

export type TdataTransportCreateDto = {
  name: string;
  tptlName: string;
  carName: string;
  level: number;
  createdAt: string;
};

export type TdataTransportUpdateDto = TdataTransportCreateDto & {
  tptlId: string;
  createdAt: Date;
  updatedAt: Date;
};
export type ITTransportForm = {
  cusId: string;
  cusName?: string;
  level: number;
  Customer?: ITCustomer;
};
export type ITTransport = {
  id: number;
} & ITTransportForm;

export type ITCustomer = {
  id: number;
  cusId: string;
  titleName: string;
  firstName: string;
  lastName: string;
  storeName?: string;
  cusIdMembersoft?: string;
  cusPriceNo?: string;
};
export interface ITFrameForm {
  id?: string;
  frameId?: string;
  carId: string;
  carName?: string;
  tptlId: string;
  tptlName?: string;
  frameStatus?: string;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
  carRegistration?: string;
  carMileage?: number;
}
export interface TFrameCarImage {
  fciId: string;
  frameId: string;
  carId: string;
  image: string;
}
export interface TFrameDetail {
  id?: number;
  fdId?: string;
  frameId: string;
  billId: string;
  status: string | null;
  userId: string;
  createdAt?: Date;
  updatedAt?: Date;
}
