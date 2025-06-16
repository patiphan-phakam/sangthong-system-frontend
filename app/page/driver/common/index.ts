export type TDriverCreateDto = {
  trId: string;
  name?: string;
  createBy?: string;
  status?: string;
  lastMiles?: number;
  carId?: String;
  checkUserId?: string;
  checkUserName?: string;
  readUserId?: string;
  readUserName?: string;
};
export type TDriver = {
  id: number;
  driverId: string;
  createdAt: Date;
  updatedAt: Date;
} & TDriverCreateDto;
export type TDriverDetailCreateDto = {
  driverId: string;
  status?: string;
  paymentType?: string;
  paymentPrice?: number;
  return?: string;
  billPrice?: number | string;
  numberCrates?: string;
  userId?: string;
  username?: string;
  payment?: {
    cash?: number;
    check?: number;
    transfer?: number;
    credit?: number;
  };
};
export type TDriverDetail = {
  id: number;
  createdAt: Date;
  updatedAt: Date;
  driverDetailBillImage: any;
  driverDetailPaymentImage: any;
  driverDetailReturnImage: any;
  driverDetailId: string;
  cusIdMembersoft: string;
  storeName: string;
  cusName: string;
  frameId?: string;
  signatureImage?: string;
} & TDriverDetailCreateDto;

export type TDriverDetailForm = {
  paymentType?: string;
  paymentPrice?: number;
  return?: string;
  payment?: {
    cash?: number;
    check?: number;
    transfer?: number;
    credit?: number;
  };
};
