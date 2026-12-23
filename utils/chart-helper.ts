import { tr } from "@/app/lib/pif/i18n";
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
  day: { days: 1, label: tr("วันนี้") },
  yesterday: { days: 2, label: tr("เมื่อวาน") },
  week: { days: 7, label: tr("อาทิตย์นี้") },
  month: { days: 30, label: tr("เดือนนี้") },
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

export function sortByDate<T extends { date: string }>(
  arr: T[],
  order: "asc" | "desc" = "asc"
): T[] {
  return [...arr].sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);

    // Handle invalid dates
    if (isNaN(dateA.getTime()) || isNaN(dateB.getTime())) {
      console.warn("Invalid date found during sorting");
      return 0;
    }

    const diff = dateA.getTime() - dateB.getTime();
    return order === "asc" ? diff : -diff;
  });
}
