export type TDriverCalendar = {
  id: number;
  calendarId: string;
  transportId: string;
  transportName: string;
  startDate: Date;
  endDate: Date;
  startTime?: Date | null;
  endTime?: Date | null;
  note?: string | null;
  userId?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type TDriverCalendarCreate = {
  transportId: string;
  transportName: string;
  startDate: Date;
  endDate: Date;
  startTime?: Date | null;
  endTime?: Date | null;
  note?: string | null;
};
