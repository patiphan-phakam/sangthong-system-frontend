import { TablePaginationConfig } from "antd";
import { TCarDetail, TDriverCarImage, TDriverDetail } from "../[id]/common";

export type TFilter = {
  date: string | Date;
  startDate?: string;
  endDate?: string;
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
  carId: string;
  createBy: string;
  name: string;
  status: string;
  trId: string;
  lastMiles: number;
  lastMilesStart: null | string;
  lastMilesEnd: null | string;
  checkUserId: string;
  checkUserName: string;
  readUserId: string;
  readUserName: string;
  carDetail?: TCarDetail;
  driverUsers: string[];
  driverDetail?: TDriverDetail[];
  DriverCarRefuel: [];
  totalDistance?: number;
  targetDistance?: number;
  driverCarImage?: TDriverCarImage[];
};
