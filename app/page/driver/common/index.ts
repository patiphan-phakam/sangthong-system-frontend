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
  return?: string;
  billPrice?: number;
  paymentPrice?: number;
  userId: string;
};
export type TDriverDetail = {
  id: number;
  createdAt: Date;
  updatedAt: Date;
  driverDetailId: string;
} & TDriverDetailCreateDto;
