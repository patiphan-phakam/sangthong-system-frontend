"use client";
import React, { useState, useMemo, useEffect } from "react";
import DashboardFilter from "./components/dashboard-filter";
import StatisticsCards from "./components/statistics-cards";
import PriceChart from "./components/price-chart";
import BillSummaryChart from "./components/bill-summary-chart ";
import SummarySaction from "./components/summary-saction";
import {
  IBillSummary,
  IBillSummaryPriceDaily,
  IPriceStats,
} from "@/utils/chart-helper";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import DashboardService from "./services/index.service";
import dayjs from "dayjs";

// Chart data types
interface ChartPriceData {
  date: string;
  price: number;
  priceInCents: number;
}

interface ChartBillData {
  date: string;
  billCount: number;
  itemCount: number;
  avgItemsPerBill: number;
}

// Time period types
type TimePeriod = "day" | "yesterday" | "week" | "month";

interface TimeRange {
  days: number;
  label: string;
  startDate?: Date;
  endDate?: Date;
}

// Statistics types

interface BillStats {
  totalBills: number;
  totalItems: number;
  avgItemsPerBill: string;
  avgBillsPerDay: string;
}

const BillDashboard: React.FC = () => {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("week");
  const [loading, setLoading] = useState<boolean>(true);

  const timeRanges: Record<TimePeriod, TimeRange> = {
    day: {
      days: 1,
      label: "Today",
      startDate: dayjs().startOf("day").toDate(),
      endDate: dayjs().endOf("day").toDate(),
    },
    yesterday: {
      days: 2,
      label: "Yesterday vs Today",
      startDate: dayjs().subtract(1, "day").startOf("day").toDate(),
      endDate: dayjs().subtract(1, "day").endOf("day").toDate(),
    },
    week: {
      days: 7,
      label: "Last 7 Days",
      startDate: dayjs().subtract(6, "day").startOf("day").toDate(),
      endDate: dayjs().endOf("day").toDate(),
    },
    month: {
      days: 30,
      label: "Last 30 Days",
      startDate: dayjs().subtract(29, "day").startOf("day").toDate(),
    },
  };

  const useAxiosAuth = UseAxiosAuth();

  const dashboardService = DashboardService(useAxiosAuth);

  const [priceData, setPriceData] = useState<IBillSummaryPriceDaily[]>([]);
  const [billSummaryData, setBillSummaryData] = useState<IBillSummary[]>([]);

  useEffect(() => {
    const fetchPriceData = async () => {
      try {
        const startDate = timeRanges[timePeriod].startDate;
        const endDate = timeRanges[timePeriod].endDate || new Date();
        const data = await dashboardService.findBillPrice(startDate, endDate);
        setPriceData(data);
      } catch (error) {
        console.error("Error fetching price data:", error);
      }
    };

    const fetchSummaryData = async () => {
      try {
        const startDate = timeRanges[timePeriod].startDate;
        const endDate = timeRanges[timePeriod].endDate || new Date();
        const data = await dashboardService.findBillSummary(startDate, endDate);
        setBillSummaryData(data);
      } catch (error) {
        console.error("Error fetching price data:", error);
      }
    };

    if (loading) {
      fetchPriceData();
      fetchSummaryData();
      setLoading(false);
    }
  }, [loading]);

  // Price statistics calculation
  const priceStats = useMemo((): IPriceStats => {
    const currentPrice = priceData[priceData.length - 1]?.price || 0;
    const previousPrice =
      priceData[priceData.length - 2]?.price || currentPrice;
    const priceChange = currentPrice - previousPrice;
    const priceChangePercent =
      previousPrice > 0
        ? ((priceChange / previousPrice) * 100).toFixed(2)
        : "0";
    const totalPrice = priceData.reduce((sum, item) => sum + item.price, 0);
    const avgPricePerDay =
      priceData.reduce((sum, item) => sum + item.price, 0) / priceData.length;
    return {
      currentPrice,
      previousPrice,
      priceChange,
      priceChangePercent,
      totalPrice,
      avgPricePerDay,
    };
  }, [priceData]);

  // Bill summary statistics calculation
  const billStats = useMemo((): BillStats => {
    const totalBills = billSummaryData.reduce(
      (sum, item) => sum + item.billCount,
      0
    );
    const totalItems = billSummaryData.reduce(
      (sum, item) => sum + item.itemCount,
      0
    );
    const avgItemsPerBill =
      totalBills > 0 ? (totalItems / totalBills).toFixed(1) : "0";
    const avgBillsPerDay =
      timePeriod !== "day"
        ? (totalBills / timeRanges[timePeriod].days).toFixed(1)
        : totalBills.toString();

    return {
      totalBills,
      totalItems,
      avgItemsPerBill,
      avgBillsPerDay,
    };
  }, [billSummaryData, timePeriod, timeRanges]);

  // Format price data for charts
  const chartPriceData = useMemo((): ChartPriceData[] => {
    return priceData.map((item) => ({
      date: dayjs(item.date).format("YYYY-MM-DD"),
      price: item.price,
      priceInCents: item.price,
    }));
  }, [priceData]);

  // Format bill summary data for charts
  const chartBillData = useMemo((): ChartBillData[] => {
    return billSummaryData.map((item) => ({
      date: dayjs(item.date).format("YYYY-MM-DD"),
      billCount: item.billCount,
      itemCount: item.itemCount,
      avgItemsPerBill: item.itemCount / item.billCount,
    }));
  }, [billSummaryData]);

  const handleTimePeriodChange = (value: TimePeriod): void => {
    setTimePeriod(value);
    setLoading(true);
  };

  return (
    <div
      style={{
        padding: "24px",
        backgroundColor: "#f5f5f5",
        minHeight: "100vh",
      }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        <DashboardFilter
          timePeriod={timePeriod}
          handleTimePeriodChange={handleTimePeriodChange}
        />

        <StatisticsCards priceStats={priceStats} billStats={billStats} />

        <PriceChart chartPriceData={chartPriceData} timePeriod={timePeriod} />

        <BillSummaryChart
          chartBillData={chartBillData}
          timePeriod={timePeriod}
        />

        {/* <SummarySaction
          priceStats={priceStats}
          timePeriod={timePeriod}
          billStats={billStats}
        /> */}
      </div>
    </div>
  );
};

export default BillDashboard;
