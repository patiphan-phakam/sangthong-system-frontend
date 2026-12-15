import { TablePaginationConfig } from "antd";
import { TCarDetail, TDriverCarImage, TDriverDetail } from "../[id]/common";

export type TFilter = {
  date: string | Date;
  startDate?: string;
  endDate?: string;
  name: string;
};

export type TmanagementData = {
  pagination: TablePaginationConfig;
  params: {};
  loading: boolean;
  dataSource: TDataSource[];
  dataSourceTotal: number;
};

export type TDataSource = {
  id: number;
  driverId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  startDate: string | Date | null;
  endDate: string | Date | null;
  carId: string;
  createBy: string;
  name: string;
  status: string;
  trId: string;
  lastMiles: number;
  lastMilesStart: {
    name: string;
    number: number;
    userId: string;
    updatedAt: string | Date;
  } | null;
  lastMilesEnd: {
    name: string;
    number: number;
    userId: string;
    updatedAt: string | Date;
  } | null;
  checkUserId: string;
  checkUserName: string;
  readUserId: string;
  readUserName: string;
  carDetail?: TCarDetail;
  driverUsers: TDriverUsers[];
  driverDetail?: TDriverDetail[];
  DriverCarRefuel: TDriverCarRefuel[];
  totalDistance?: number;
  targetDistance?: number;
  driverCarImage?: TDriverCarImage[];
  distance: number;
  consumptionRate: number;
};

export type TDriverUsers = {
  name: string;
  userId: string;
  nickname: string;
};

export type TDriverCarRefuel = {
  id: number;
  driverId: string;
  carId: string;
  price: number;
  createdAt: string | Date | null;
  updatedAt: string | Date | null;
  lastMiles: number;
  image: string;
  updatedId: string | Date | null;
  updatedName: string | Date | null;
};
