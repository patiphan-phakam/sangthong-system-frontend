import { ICalendarUser } from "../components/create-teams";

export type TDriverCalendar = {
  id: number;
  calendarId: string;
  transport: TTransport[];
  startDate: Date;
  endDate: Date;
  startTime?: Date | null;
  endTime?: Date | null;
  note?: string | null;
  userId?: string | null;
  calendarUser?: ICalendarUser | null;
  createdAt: Date;
  updatedAt: Date;
};

export type TUser = {
  userId: string;
  name: string;
  email: string;
  nickname: string;
  firstName: string;
  lastName: string;
};

export type TTransport = {
  tptlId: string;
  name: string;
};

export type TDriverCalendarCreate = {
  transport: string[];
  startDate: Date;
  endDate: Date;
  startTime?: Date | null;
  endTime?: Date | null;
  note?: string | null;
};
