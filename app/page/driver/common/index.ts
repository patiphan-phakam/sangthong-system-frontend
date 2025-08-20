export type TDriverCreateDto = {
  trId: string;
  name?: string;
  startDate?: Date;
  endDate?: Date;
  createBy?: string;
  status?: string;
  lastMiles?: number;
  lastMilesStart?: {
    number: number;
    userId: string;
    name: string;
    updatedAt: Date;
  };
  lastMilesEnd?: {
    number: number;
    userId: string;
    name: string;
    updatedAt: Date;
  };
  carId?: string;
  checkUserId?: string;
  checkUserName?: string;
  readUserId?: string;
  readUserName?: string;
  carDetail?: {
    carBrand?: string;
    carMileage?: string;
    carModel?: string;
    carName?: string;
    carRegistration?: string;
  };
  trdlevel?: number;
  tlclevel?: number;
  driverUsers: { userId: string; name: string; nickname: string }[];
  totalPrice?: number;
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
  latitude?: number;
  longitude?: number;
  frameRemark?: string;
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
  returnSelect?: string[];
  payment?: {
    cash?: number;
    check?: number;
    transfer?: number;
    credit?: number;
  };
};
export type TransportationRouteFormDriver = {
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
  carBrand?: string;
  carMileage?: string;
  carModel?: string;
  carName?: string;
  carRegistration?: string;
  totalPrice?: number;
};
export type TransportationRouteDetail = {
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
  latitude?: number;
  longitude?: number;
  trdlevel?: number;
  tlclevel?: number;
};
export type TDetailCarRefuel = {
  id: number;
  driverId: string;
  carId: string;
  price: number;
  createdAt: string;
  updatedAt: string;
  lastMiles?: string;
};
export type ITDriverLog = {
  id: number;
  driLogId: string;

  driId: string;
  action: string;
  cusId?: string;
  driverDetailId?: string;
  storeName?: string;
  userId?: string;
  username?: string;
  detail?: string;
  createdAt: Date;
  updatedAt: Date;
};
