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
  };
  numberCrates: string;
  userName: string;
  latitude: number;
  longitude: number;
  trdlevel: null | string;
  tlclevel: null | string;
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
