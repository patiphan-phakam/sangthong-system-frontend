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
  day: { days: 1, label: "วันนี้" },
  yesterday: { days: 2, label: "เมื่อวาน" },
  week: { days: 7, label: "อาทิตย์นี้" },
  month: { days: 30, label: "เดือนนี้" },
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
