import { formatDate } from "@/utils";
import {
  formatTooltipDate,
  timeRanges,
  TTimePeriod,
} from "@/utils/chart-helper";
import { Row, Col, Card } from "antd";
import {
  ResponsiveContainer,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Legend,
  Line,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import { IchartPriceStataticData } from "./statistics-cards";

export interface ChartPriceData {
  date: string;
  price: number;
  priceInCents: number;
  type: string;
  color: string;
}

interface Props {
  chartPriceData: ChartPriceData[];
  timePeriod: TTimePeriod;
  chartPriceStataticData: IchartPriceStataticData[];
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: ChartPriceData;
  }>;
  label?: string;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: ChartPriceData;
  }>;
  label?: string;
}

const PriceChart: React.FC<Props> = ({
  timePeriod,
  chartPriceData,
  chartPriceStataticData,
}) => {
  const transformedData = () => {
    const dateGroups: { [key: string]: { [key: string]: number } } = {};
    const allTypes = new Set<string>();

    chartPriceData.forEach((item) => {
      if (!dateGroups[item.date]) {
        dateGroups[item.date] = {};
      }
      dateGroups[item.date][item.type] = item.price;
      allTypes.add(item.type);
    });

    // Create final data structure with all types for each date
    return Object.keys(dateGroups).map((date) => {
      const dateData: any = { date };
      allTypes.forEach((type) => {
        dateData[type] = dateGroups[date][type] || 0;
      });
      return dateData;
    });
  };

  const data = transformedData();
  const types = Array.from(new Set(chartPriceData.map((item) => item.type)));

  const colors = [
    "#1890ff",
    "#52c41a",
    "#fa541c",
    "#722ed1",
    "#eb2f96",
    "#13c2c2",
  ];

  // Custom tooltip formatter
  const CustomTooltip: React.FC<TooltipProps> = ({
    active,
    payload,
    label,
  }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white  border-gray-200 rounded shadow-lg">
          <p className="font-medium text-gray-800 mb-2">{`วันที่: ${label}`}</p>
          {payload.map((entry: any, index) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {`${entry.name}: ฿${entry.value?.toLocaleString()}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Format Y-axis labels to show Thai Baht
  const formatYAxis = (value: number): string => {
    if (value >= 1000000) {
      return `฿${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `฿${(value / 1000).toFixed(0)}K`;
    }
    return `฿${value}`;
  };

  return (
    <div className="w-full bg-white">
      <div className="p-6">
        <p className="text-base font-bold text-gray-800 mb-6 ">
          {`ยอดขายตามประเภทการขนส่ง - ${timeRanges[timePeriod].label}`}
        </p>

        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{
                top: 20,
                right: 30,
                left: 20,
                bottom: 60,
              }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={80}
                interval={0}
              />
              <YAxis tickFormatter={formatYAxis} tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              {types.map((type, index) => (
                <Line
                  key={type}
                  type="monotone"
                  dataKey={type}
                  stroke={
                    chartPriceStataticData.find((x) => x.type === type)?.color
                  }
                  strokeWidth={3}
                  dot={{
                    fill: chartPriceStataticData.find((x) => x.type === type)
                      ?.color,
                    strokeWidth: 2,
                    r: 6,
                  }}
                  activeDot={{
                    r: 8,
                    fill: chartPriceStataticData.find((x) => x.type === type)
                      ?.color,
                  }}
                  name={type}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default PriceChart;
