import { TablePaginationConfig } from "antd";
import { Dayjs } from "dayjs";

export type TmanagementDataDescription = {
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
  startDate: any;
  endDate: any;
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
  address?: string;
};
export interface ITFrameForm {
  id?: string;
  frameId?: string;
  carId?: string;
  carName?: string;
  tptlId?: string;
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
  id: number;
  fdId?: string;
  frameId: string;
  billId: string;
  status: string | null;
  level: number;
  userId: string;
  createdAt?: Date;
  updatedAt?: Date;
}
export type TdataBillImages = {
  id: number;
  fbiId: string;
  frameId: string;
  billId: string;
  image: string;
  frame: string;
};

export type TmanagementData = {
  pagination: TablePaginationConfig;
  loading: boolean;
  titleModal: string;
  statusModal: boolean;
  dataBill: TdataBill[];
  dataBillCount: number;
};

export type TmanagementDataDetail = {
  pagination: TablePaginationConfig;
  loading: boolean;
  dataBillWithDrawDetailCount: number;
  dataBill: TdataBill | null;
};

//--->>bill<<---//
export type TdataBill = {
  id: number;
  billId: string;
  cusId: string;
  cusIdMembersoft?: string | null;
  cusName: string;
  storeName: string;
  totalPrice: number;
  remark?: string | null;
  billStatus: "NEW" | "INPROGRESS" | "CANCEL" | "COMPLETE";
  billWithdrawStatus: string | null;
  billCheckStatus: string | null;
  billPackingStatus: string | null;
  packingStatus: string | null;
  paymentType: string;
  paymentPeriod: string;
  shippingAddress: string;
  createdAt?: string | null | Date | undefined;
  updatedAt: Date | string;
  billDetail: any[] | null;
  images?: TdataBillImages[];
};

export type TBillsTranfer = {
  bill_id: string;
  store_name: string;
  create_at: string | Date;
  bill_date: string | Date | null;
  cus_id_membersoft: string;
};

export type TransportationRouteCreateInput = {
  trId?: string;
  name?: string;
  createBy?: string;
  carRegistration?: string;
  carMileage?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  checkStatus?: string | null;
  readStatus?: string | null;
};

export type TransportationRouteDetailCreateManyInput = {
  id?: number;
  trdId?: string;
  frameId: string;
  trId: string;
  tptlId: string;
  name: string;
  level: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type TransportationRouteListCheck = {
  trid: string;
  routename: string;
  createBy: string;
  createAt: string;
  detailnames: string;
  carid?: string;
  checkUserId?: string;
  checkUserName?: string;
  readUserId?: string;
  readUserName?: string;
};

export type TransportationRouteListCheckDetail = {
  fdFrameId: string;
  cusIdMembersoft: string;
  cusName: string;
  storeName: string;
  numberCrates: string;
  totalPrice: string;
  readStatus: string;
  rowpri: string | null;
  rowsec: string | null;
  rowFive: string | null;
  rowFour: string | null;
  rowThree: string | null;
  fdRemark?: string;
  image: any[];
};

export type FrameLogCreateManyInput = {
  id?: number;
  frameLogId?: string;
  frameId: string;
  userId: string;
  completeAt?: Date | string | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
  action?: string | null;
  cusId?: string | null;
  detail?: string | null;
  username: string;
};
