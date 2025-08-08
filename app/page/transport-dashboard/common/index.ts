export type TTransportDashboard = {
  id: string;
  transportName: string;
  userId: string;
  startDate: string;
  endDate: string;
  totalStores: number;
  remainingStores: number;
  createdAt: string;
};

export type TTransportActionDashboard = {
  id: number;
  tradId: string;
  remark: string;
  createdBy?: string;
  createdAt: string;
  transportName?: string;
};

export type TMonthlyActionData = {
  month: string;
  actions: number;
  monthYear: string;
};
