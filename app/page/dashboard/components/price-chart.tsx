import { formatDate } from "@/utils";
import { TTimePeriod } from "@/utils/chart-helper";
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
} from "recharts";

interface ChartPriceData {
  date: string;
  price: number;
  priceInCents: number;
}

interface Props {
  chartPriceData: ChartPriceData[];
  timePeriod: TTimePeriod;
}

const PriceChart: React.FC<Props> = ({ timePeriod, chartPriceData }) => {
  const formatTooltipDate = (label: string): string => {
    const date = new Date(label);
    return timePeriod === "day"
      ? date.toLocaleString()
      : date.toLocaleDateString();
  };

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: "24px" }}>
      <Col span={24}>
        <Card title={`Price Trend `}>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={chartPriceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={formatDate}
              />
              <Tooltip
                formatter={(value: number) =>
                  `$${Number(value).toFixed(2)} Price`
                }
                labelFormatter={formatTooltipDate}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="price"
                stroke="#1890ff"
                strokeWidth={3}
                dot={{ fill: "#1890ff", strokeWidth: 2, r: 5 }}
                name="Price ($)"
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </Col>
    </Row>
  );
};

export default PriceChart;
