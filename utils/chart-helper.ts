export interface IBillSummaryPriceDaily {
  id: number;
  bspdId: string;
  type: string;
  date: Date;
  price: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBillSummary {
  id: number;
  bsId: string;
  date: Date;
  billCount: number;
  itemCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TTimeRange {
  days: number;
  label: string;
}

export interface IPriceStats {
  currentPrice: number;
  previousPrice: number;
  priceChange: number;
  totalPrice: number;
  avgPricePerDay: number;
  priceChangePercent: string;
}

export interface IBillStats {
  totalBills: number;
  totalItems: number;
  avgItemsPerBill: string;
  avgBillsPerDay: string;
}

export type TTimePeriod = "day" | "yesterday" | "week" | "month";

export const timeRanges: Record<TTimePeriod, TTimeRange> = {
  day: { days: 1, label: "Today" },
  yesterday: { days: 2, label: "Yesterday vs Today" },
  week: { days: 7, label: "Last 7 Days" },
  month: { days: 30, label: "Last 30 Days" },
};

export const formatTooltipDate = (
  label: string,
  timePeriod: string
): string => {
  const date = new Date(label);
  return timePeriod === "day"
    ? date.toLocaleString()
    : date.toLocaleDateString();
};
