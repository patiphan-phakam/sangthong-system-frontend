import { AxiosInstance } from "axios";
import { TDriverCalendar } from "../types/driverCalendar.type";

const calendarUrl = "api/driver-calendar";

export interface ICalendarServices {
  findAll: () => Promise<TDriverCalendar[]>;
  create: (data: any) => Promise<any>;
  delete: (carlendarId: string) => Promise<any>;
}

const DriverCalendarServices = (
  axiosInstance: AxiosInstance
): ICalendarServices => ({
  findAll: async () =>
    await axiosInstance.get(`${calendarUrl}`).then((res) => res.data),
  create: async (data) =>
    await axiosInstance.post(`${calendarUrl}`, data).then((res) => res.data),
  delete: async (carlendarId) =>
    await axiosInstance
      .delete(`${calendarUrl}/${carlendarId}`)
      .then((res) => res.data),
});
export default DriverCalendarServices;
