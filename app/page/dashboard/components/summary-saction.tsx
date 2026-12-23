import { tr } from "@/app/lib/pif/i18n";
import { IBillStats, IPriceStats, TTimePeriod } from "@/utils/chart-helper";
import { Row, Col, Card } from "antd";
import Title from "antd/es/typography/Title";

interface Props {
  priceStats: IPriceStats;
  timePeriod: TTimePeriod;
  billStats: IBillStats;
}

const SummarySaction: React.FC<Props> = ({
  timePeriod,
  priceStats,
  billStats,
}) => {
  return (
    <Row gutter={[16, 16]} style={{ marginTop: "24px" }}>
      <Col span={24}>
        <Card title={tr("สรุปช่วงเวลา")}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}>
              <div
                style={{
                  textAlign: "center",
                  padding: "20px",
                  backgroundColor: "#f0f2ff",
                  borderRadius: "8px",
                }}>
                <Title
                  level={3}
                  style={{ color: "#1890ff", margin: "0 0 8px 0" }}>
                  ${priceStats.totalPrice}
                </Title>
                <p style={{ margin: 0, color: "#666", fontWeight: "bold" }}>
                  Total Price
                </p>
              </div>
            </Col>
            <Col xs={24} sm={8}>
              <div
                style={{
                  textAlign: "center",
                  padding: "20px",
                  backgroundColor: "#f6ffed",
                  borderRadius: "8px",
                }}>
                <Title
                  level={3}
                  style={{ color: "#52c41a", margin: "0 0 8px 0" }}>
                  {billStats.totalBills}
                </Title>
                <p style={{ margin: 0, color: "#666", fontWeight: "bold" }}>
                  Total Bills
                </p>
              </div>
            </Col>
            <Col xs={24} sm={8}>
              <div
                style={{
                  textAlign: "center",
                  padding: "20px",
                  backgroundColor: "#fff2e8",
                  borderRadius: "8px",
                }}>
                <Title
                  level={3}
                  style={{ color: "#fa8c16", margin: "0 0 8px 0" }}>
                  {billStats.totalItems}
                </Title>
                <p style={{ margin: 0, color: "#666", fontWeight: "bold" }}>
                  Total Items
                </p>
              </div>
            </Col>
          </Row>
        </Card>
      </Col>
    </Row>
  );
};

export default SummarySaction;
