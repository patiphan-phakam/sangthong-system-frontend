import { IPriceStats } from "@/utils/chart-helper";
import {
  DollarOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  FileTextOutlined,
  ShoppingOutlined,
} from "@ant-design/icons";
import { Row, Col, Card, Statistic, Tag } from "antd";

interface Props {
  priceStats: IPriceStats;
  billStats: {
    totalBills: number;
    totalItems: number;
  };
}
const StatisticsCards: React.FC<Props> = ({ priceStats, billStats }) => {
  return (
    <Row gutter={[16, 16]} style={{ marginBottom: "24px" }}>
      <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title="Total Price"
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
            title="Average Price/Day"
            value={priceStats.avgPricePerDay}
            prefix={<DollarOutlined />}
            precision={2}
            valueStyle={{ color: "#ff7418" }}
          />
        </Card>
      </Col>
      {/* <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title="Price Change"
            value={Math.abs(priceStats.priceChange)}
            prefix={
              priceStats.priceChange >= 0 ? (
                <ArrowUpOutlined />
              ) : (
                <ArrowDownOutlined />
              )
            }
            precision={2}
            valueStyle={{
              color: priceStats.priceChange >= 0 ? "#3f8600" : "#cf1322",
            }}
            suffix={
              <Tag color={priceStats.priceChange >= 0 ? "green" : "red"}>
                {priceStats.priceChangePercent}%
              </Tag>
            }
          />
        </Card>
      </Col> */}
      <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title="Total Bills"
            value={billStats.totalBills}
            prefix={<FileTextOutlined />}
            valueStyle={{ color: "#722ed1" }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card>
          <Statistic
            title="Total Items"
            value={billStats.totalItems}
            prefix={<ShoppingOutlined />}
            valueStyle={{ color: "#52c41a" }}
          />
        </Card>
      </Col>
    </Row>
  );
};

export default StatisticsCards;
