"use client";

import { motion } from "framer-motion";
import React, { useEffect, useState } from "react";
import rankdata from "./utils/data.json";
import { TableSales } from "./components/table-sales";
import { IWallboardType, RankData } from "./common";
import { TableEfficiency } from "./components/table-efficiency";
import { TableCustomers } from "./components/table-customers";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import dayjs, { Dayjs } from "dayjs";
import WallboardBillServices from "./services/wall-board.services";

export default function WallBoardPage() {
  const useAxiosAuth = UseAxiosAuth();
  const wallboardbillServices = WallboardBillServices(useAxiosAuth);
  const [loading, setLoading] = useState<boolean>(true);
  const [data1, setData1] = useState<IWallboardType[]>([]);
  const [data2, setData2] = useState<IWallboardType[]>([]);
  const [data3, setData3] = useState<IWallboardType[]>([]);
  const [time, setTime] = useState<Dayjs>();

  useEffect(() => {
    if (loading) fecthData();
  }, [loading]);

  const fecthData = async () => {
    const response = await wallboardbillServices.findByProId("");
    const withdrawData = response.filter((item) => item.Type === "withdraw");
    const packData = response.filter((item) => item.Type === "pack");
    const checkData = response.filter((item) => item.Type === "check");
    setData1(withdrawData);
    setData2(packData);
    setData3(checkData);
    setTime(dayjs());
    setLoading(false);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setLoading(true);
    }, 5 * 60 * 1000); // 5 minutes
    // }, 5000); // 5 sec for test
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-green-50 to-emerald-100 py-8 px-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center mb-12"
      >
        <h1 className="text-5xl font-bold bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent mb-4">
          🏆 Team Performance Dashboard
        </h1>
        <p className="text-gray-600 text-lg font-medium">
          แดชบอร์ดติดตามผลงานทีม - อัพเดทแบบเรียลไทม์
        </p>
      </motion.div>
      <div className="max-w-[2000px] mx-auto grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-3 gap-6 px-6">
        <TableSales data={data1} />
        <TableEfficiency data={data2} />
        <TableCustomers data={data3} />
      </div>

      {/* Stats Footer */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.8 }}
        className="mt-16 text-center"
      >
        <div className="inline-flex items-center gap-2 bg-white/70 backdrop-blur-sm px-6 py-3 rounded-full shadow-lg">
          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-gray-600 font-medium">
            อัพเดทล่าสุด: {dayjs(time).format("DD / MM / YY HH:mm")} น.
          </span>
        </div>
      </motion.div>

      <style jsx>{`
        .modern-table .ant-table-thead > tr > th {
          background: linear-gradient(135deg, #f0fdf4, #dcfce7) !important;
          color: #065f46 !important;
          font-weight: 600 !important;
          border-bottom: 2px solid #d1fae5 !important;
        }
        .modern-table .ant-table-tbody > tr > td {
          border-bottom: 1px solid #e5e7eb !important;
          padding: 16px 12px !important;
        }
        .modern-table .ant-table-tbody > tr:last-child > td {
          border-bottom: none !important;
        }
      `}</style>
    </div>
  );
}
