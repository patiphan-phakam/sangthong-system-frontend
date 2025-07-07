import { TTimePeriod } from "@/utils/chart-helper";
import { Row, Col, Select } from "antd";
import Title from "antd/es/typography/Title";

interface Props {
  timePeriod: TTimePeriod;
  handleTimePeriodChange: (value: TTimePeriod) => void;
}

const DashboardFilter: React.FC<Props> = ({
  timePeriod,
  handleTimePeriodChange,
}) => {
  return (
    <Row gutter={[16, 16]} style={{ marginBottom: "24px" }}>
      <Col span={12}>
        <Title level={2} style={{ margin: 0 }}>
          Bill Summary Dashboard
        </Title>
      </Col>
      <Col span={12} style={{ textAlign: "right" }}>
        <Select
          options={[
            {
              label: "Today",
              value: "day",
            },
            {
              label: "Yesterday",
              value: "yesterday",
            },
            {
              label: "This Week",
              value: "week",
            },
            {
              label: "This Month",
              value: "month",
            },
          ]}
          value={timePeriod}
          onChange={handleTimePeriodChange}
        />
      </Col>
    </Row>
  );
};

export default DashboardFilter;
