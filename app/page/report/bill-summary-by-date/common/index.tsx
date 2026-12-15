import { Dayjs } from "dayjs";

export type ITypeBillSummary = {
  bsdId: string;
  check: string;
  checkItem: number;
  createdAt: Date | string;
  date: Date | string;
  id: number;
  pack: string;
  packItem: number;
  updatedAt: string;
  userId: string;
  withdraw: string;
  withdrawItem: number;
  startDate: string;
  endDate:  string;
  user: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    nickname: string;
  };
};
