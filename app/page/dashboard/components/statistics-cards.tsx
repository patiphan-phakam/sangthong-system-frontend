import { tr } from "@/app/lib/pif/i18n";
import { IPriceStats } from "@/utils/chart-helper";
import {
  DollarOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  FileTextOutlined,
  ShoppingOutlined,
} from "@ant-design/icons";
import { Row, Col, Card, Statistic, Tag } from "antd";

export interface IchartPriceStataticData {
  total: number;
  type: string;
  color: string;
}

interface Props {
  priceStats: IPriceStats;
  billStats: {
    totalBills: number;
    totalItems: number;
  };
  chartPriceStataticData: IchartPriceStataticData[];
}
const StatisticsCards: React.FC<Props> = ({
  priceStats,
  billStats,
  chartPriceStataticData,
}) => {
  return (
    <Row gutter={[16, 16]} style={{ marginBottom: "24px" }}>
      <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title={tr("ยอดขายทั้งหมด")}
            value={priceStats.totalPrice}
            prefix={<DollarOutlined />}
            precision={2}
            valueStyle={{ color: "#1890ff" }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title={tr("ยอดขายเฉลี่ย/วัน")}
            value={priceStats.avgPricePerDay}
            prefix={<DollarOutlined />}
            precision={2}
            valueStyle={{ color: "#ff7418" }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title={tr("บิลทั้งหมด")}
            value={billStats.totalBills}
            prefix={<FileTextOutlined />}
            valueStyle={{ color: "#722ed1" }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title={tr("รายการสินค้าทั้งหมด")}
            value={billStats.totalItems}
            prefix={<ShoppingOutlined />}
            valueStyle={{ color: "#52c41a" }}
          />
        </Card>
      </Col>
      {chartPriceStataticData.map((x, index) => (
        <Col key={index} xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title={x.type}
              value={x.total}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: x.color }}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
};

export default StatisticsCards;
