import { TDataSource } from "../../common";

export type TmanageData = {
  loading: boolean;
  dataSource: TDataSource | undefined;
};

export type TCarDetail = {
  carName: string;
  carBrand: string;
  carModel: string;
  carMileage: number;
  carRegistration: string;
};

export type TDriverDetail = {
  id: number;
  driverId: string;
  driverDetailId: string;
  billId: null | string;
  createdAt: string | Date;
  updatedAt: string | Date;
  billPrice: number;
  paymentPrice: null | string;
  paymentType: null | string;
  return: null | string;
  status: string;
  userId: string;
  cusIdMembersoft: string;
  cusName: string;
  storeName: string;
  signatureImage: string;
  frameId: string;
  frameRemark: string;
  payment: {
    cash: number;
    check: number;
    transfer: number;
    credit: number;
  };
  numberCrates: string;
  userName: string;
  latitude: number;
  longitude: number;
  trdlevel: null | string;
  tlclevel: null | string;
  driverDetailBillImage: TDriverDetailBillImage[];
  driverDetailPaymentImage: TDriverDetailBillImage[];
  driverDetailReturnImage: TDriverDetailBillImage[];
  billPackImages: TDriverDetailBillImage[];
  billCheckImages: TBillCheckImages[];
  driverLogs: TDriverLogs[];
};

export type TDriverCarImage = {
  id: number;
  driverId: string;
  carId: string;
  image: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  driverCarImageId: string;
  remark: string;
};

export type TDriverDetailBillImage = {
  id: number;
  ddbiId: string;
  billId: string | null;
  image: string;
  createdAt: string;
  updatedAt: string;
  driverDetailId: string;
};

export type TBillCheckImages = {
  id: number;
  bciId: string;
  billCheckId: string;
  image: string;
  createdAt: string | Date;
  updatedAt: string | Date;
};

export type TDriverLogs = {
  id: number;
  driLogId: string;
  driId: string;
  driverDetailId: string;
  action: string;
  cusId: string | null;
  storeName: string;
  userId: string;
  username: string;
  detail: string;
  createdAt: string | Date;
  updatedAt: string | Date;
};
