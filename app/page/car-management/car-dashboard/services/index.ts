import { message } from "antd";
import { AxiosInstance } from "axios";
import { ITypeCar } from "../../cars/common";
import { ITypeDashboardCar } from "../common";
export interface ITCarDashboardServices {
  findAll: () => Promise<{
    carsWithDueStatus: ITypeDashboardCar[];
    carCount: number;
    carStatus: number;
  }>;
}

const CarDashboardService = (
  axiosinstance: AxiosInstance
): ITCarDashboardServices => {
  const bascarUrl = "api/dashboard-car";
  return {
    findAll: async () => {
      return await axiosinstance
        .get(`${bascarUrl}`)
        .then(({ data }) => {
          return data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
  };
};
export default CarDashboardService;
