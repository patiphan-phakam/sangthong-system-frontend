import { AxiosInstance } from "axios";
import { TDriverCalendar } from "../types/driverCalendar.type";
import { ICalendarUser } from "../components/create-teams";

const calendarUrl = "api/driver-calendar";
const calendarUserUrl = "api/calendar-user";

export interface ICalendarServices {
  findAll: () => Promise<TDriverCalendar[]>;
  create: (data: any) => Promise<any>;
  delete: (carlendarId: string) => Promise<any>;
  findAllCalendarUser: () => Promise<ICalendarUser[]>;
  createCalendarUser: (data: any) => Promise<ICalendarUser>;
  deleteCalendarUser: (calendarUserId: string) => Promise<any>;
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
  findAllCalendarUser: async () =>
    await axiosInstance.get(`${calendarUserUrl}`).then((res) => res.data),
  createCalendarUser: async (data) =>
    await axiosInstance
      .post(`${calendarUserUrl}/teams`, data)
      .then((res) => res.data),
  deleteCalendarUser: async (calendarUserId) =>
    await axiosInstance
      .delete(`${calendarUserUrl}/${calendarUserId}`)
      .then((res) => res.data),
});
export default DriverCalendarServices;
