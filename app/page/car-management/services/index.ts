import { TablePaginationConfig, message } from "antd";
import { AxiosInstance } from "axios";
import { skip } from "node:test";

const CarManagementService = (axiosinstance: AxiosInstance) => {
  const bascarUrl = "api/car";

  return {
    findAll: async (pagination: TablePaginationConfig) => {
      const condition = {
        take: pagination.pageSize,
        skip: pagination.current,
      };
      return await axiosinstance
        .get(`${bascarUrl}`, { params: condition })
        .then((res) => {
          return res.data;
        })
        .catch((err) => {
          return message.error(`${err}`);
        });
    },
  };
};
export default CarManagementService;
