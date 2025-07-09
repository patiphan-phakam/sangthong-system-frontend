import { TTimePeriod } from "@/utils/chart-helper";
import { Row, Col, Select, Space, DatePicker, Form } from "antd";
import { useForm } from "antd/es/form/Form";
import Title from "antd/es/typography/Title";
import dayjs, { Dayjs } from "dayjs";
import { useMemo } from "react";

const { RangePicker } = DatePicker;

export interface TimeRange {
  days: number;
  label: string;
  startDate?: Date;
  endDate?: Date;
}

export interface IDateRange {
  startDate: Date;
  endDate: Date;
}

interface Props {
  timePeriod: TTimePeriod;
  handleTimePeriodChange: (value: TTimePeriod) => void;
  dateType: string;
  setDateType: (dateType: string) => void;
  dateRange: IDateRange;
  setDateRange: (dateRange: IDateRange) => void;
  setLoading: (status: boolean) => void;
}

const DashboardFilter: React.FC<Props> = ({
  timePeriod,
  handleTimePeriodChange,
  dateType,
  setDateType,
  dateRange,
  setDateRange,
  setLoading,
}) => {
  const [form] = useForm();

  const handleChangeDate = (date: any) => {
    setDateRange({
      startDate: date[0].toDate(),
      endDate: date[1].toDate(),
    });
    setLoading(true);
  };
  const handleChangeDateType = (dateType: string) => {
    setDateType(dateType);
    setLoading(true);
  };

  useMemo(() => {
    form.setFieldsValue({
      typeDate: dateType,
      rangeDate: timePeriod,
      selectDate: [
        dayjs(dateRange.startDate).startOf("day"),
        dayjs(dateRange.endDate).endOf("day"),
      ],
    });
  }, [dateType, timePeriod, dateRange]);

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: "24px" }}>
      <Col span={12}>
        <Title level={2} style={{ margin: 0 }}>
          Bill Summary Dashboard
        </Title>
      </Col>
      <Col span={12} style={{ textAlign: "right" }}>
        <Space>
          <Form form={form} layout="inline">
            <Form.Item name={"typeDate"} className="m-0" label="แบบเวลา">
              <Select
                options={[
                  {
                    label: "Date Range",
                    value: "DATE_RANGE",
                  },
                  {
                    label: "Select Date",
                    value: "SELECT_DATE",
                  },
                ]}
                value={dateType}
                onChange={handleChangeDateType}
              />
            </Form.Item>
            {dateType === "SELECT_DATE" ? (
              <Form.Item name={"selectDate"} className="m-0" label="ช่วงเวลา">
                <RangePicker className="w-full" onChange={handleChangeDate} />
              </Form.Item>
            ) : (
              <Form.Item name={"rangeDate"} className="m-0" label="ช่วงเวลา">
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
                  onChange={handleTimePeriodChange}
                />
              </Form.Item>
            )}
          </Form>
        </Space>
      </Col>
    </Row>
  );
};

export default DashboardFilter;
