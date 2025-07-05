import { message } from "antd";
import { AxiosInstance } from "axios";
import { ITypeCar } from "../../cars/common";
export interface ITCarDashboardServices {
  findAll: () => Promise<{
    carsWithDueStatus: {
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
    }[];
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
