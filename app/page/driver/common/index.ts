export type TDriverCreateDto = {
  trId: string;
  name?: string;
  createBy?: string;
  status?: string;
  lastMiles?: number;
  carId?: String;
};
export type TDriver = {
  id: number;
  driverId: string;
  createdAt: Date;
  updatedAt: Date;
} & TDriverCreateDto;
export type TDriverDetailCreateDto = {
  driverId: string;
  billId: string;
  status?: string;
  paymentType?: string;
  paymentPrice?: number;
  return?: string;
  billPrice?: number;

  userId: string;
};
export type TDriverDetail = {
  id: number;
  createdAt: Date;
  updatedAt: Date;
  driverDetailBillImage: any;
  driverDetailPaymentImage: any;
  driverDetailReturnImage: any;
  driverDetailId: string;
} & TDriverDetailCreateDto;
export type TDriverDetailForm = {
  paymentType?: string;
  paymentPrice?: number;
  return?: string;
};
