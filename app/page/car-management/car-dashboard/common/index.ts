export type ITypeDashboardCar = {
  carBrand: string;
  carId: string;
  carMileage: number;
  carModel: string;
  carName: string;
  carRegistration: string;
  carStart: string;
  checkStatus: string;
  createAt: string | Date;
  id: number;
  nextCheck: number | null;
  nextDue: Date | null;
  status: boolean;
  updateAt: string | Date;
  type: string;
  daysLeft: number;
};
