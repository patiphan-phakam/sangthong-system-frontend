import { formatDate } from "@/utils";
import { timeRanges, TTimePeriod } from "@/utils/chart-helper";
import { Row, Col, Card } from "antd";
import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Legend,
  Bar,
  Line,
  BarChart,
  Tooltip,
} from "recharts";

interface ChartBillData {
  date: string;
  billCount: number;
  itemCount: number;
  avgItemsPerBill: number;
}

interface Props {
  chartBillData: ChartBillData[];
  timePeriod: TTimePeriod;
}

const BillSummaryChart: React.FC<Props> = ({ timePeriod, chartBillData }) => {
  const formatTooltipDate = (label: string): string => {
    const date = new Date(label);
    return timePeriod === "day"
      ? date.toLocaleString()
      : date.toLocaleDateString();
  };

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={`Bill Count & Items - ${timeRanges[timePeriod].label}`}>
          <ResponsiveContainer width="100%" height={350}>
            <ComposedChart data={chartBillData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={formatDate}
              />
              <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                formatter={(value: number, name: string) => [value, name]}
                labelFormatter={formatTooltipDate}
              />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="billCount"
                fill="#722ed1"
                name="Bill Count"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="itemCount"
                stroke="#52c41a"
                strokeWidth={2}
                name="Item Count"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      </Col>
      <Col xs={24} lg={12}>
        <Card
          title={`Average Items per Bill - ${timeRanges[timePeriod].label}`}>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartBillData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={formatDate}
              />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value: number) => [
                  value.toFixed(1),
                  "Avg Items per Bill",
                ]}
                labelFormatter={formatTooltipDate}
              />
              <Legend />
              <Bar
                dataKey="avgItemsPerBill"
                fill="#fa8c16"
                name="Avg Items per Bill"
              />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </Col>
    </Row>
  );
};

export default BillSummaryChart;
