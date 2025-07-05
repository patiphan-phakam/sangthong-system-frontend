import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { ITypeDashboardCar } from "../common";

export interface props {
  data: ITypeDashboardCar[];
}

const ChartPage: React.FC<props> = ({ data }): React.ReactElement => {
  const [statusCount, setStatusCount] = useState({
    normal: 0,
    warning: 0,
    error: 0,
  });
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = () => {
    const count = { normal: 0, warning: 0, error: 0 };
    data.forEach((item) => {
      const status = getStatus(item);
      count[status] = (count[status] || 0) + 1;
    });

    setStatusCount(count);
  };

  const COLORS = {
    normal: "#00C49F", // ปกติ
    warning: "#FFBB28", // ใกล้ถึง
    error: "#FF4444", // เลยกำหนด
  };

  const getStatus = (values: any): "normal" | "warning" | "error" => {
    const nextCheck =
      values.nextCheck !== null ? Number(values.nextCheck) : null;
    const daysLeft = values.daysLeft !== null ? values.daysLeft : null;

    if (
      (nextCheck !== null && nextCheck > 0 && nextCheck <= 1000) ||
      (daysLeft !== null && daysLeft > 0 && daysLeft <= 1)
    ) {
      return "warning";
    } else if (
      (nextCheck !== null && nextCheck < 0) ||
      (daysLeft !== null && daysLeft < 0)
    ) {
      return "error";
    }

    return "normal";
  };

  const chartData = [
    { name: "ปกติ", value: statusCount.normal },
    { name: "ใกล้ถึงวันเช็คสภาพ", value: statusCount.warning },
    { name: "เลยกำหนดเช็คสภาพ", value: statusCount.error },
  ];

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "center", // centers horizontally
          alignItems: "center", // centers vertically
          height: 340,
          width: "100%",
        }}
      >
        <PieChart width={400} height={340}>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={100}
            label
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={
                  index === 0
                    ? COLORS.normal
                    : index === 1
                    ? COLORS.warning
                    : COLORS.error
                }
              />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </div>
    </div>
  );
};

export default ChartPage;
