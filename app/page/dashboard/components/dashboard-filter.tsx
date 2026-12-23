import { tr } from "@/app/lib/pif/i18n";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";
import { TTimePeriod } from "@/utils/chart-helper";
import { Row, Col, Select, Space, DatePicker, Form, Button } from "antd";
import { useForm } from "antd/es/form/Form";
import Title from "antd/es/typography/Title";
import { Dayjs } from "dayjs";
import { useEffect, useMemo } from "react";

const { RangePicker } = DatePicker;

export interface TimeRange {
  days: number;
  label: string;
  startDate?: Date;
  endDate?: Date;
}

export interface IDateRange {
  startDate: Dayjs;
  endDate: Dayjs;
}

interface Props {
  dateRange: IDateRange;
  setDateRange: (dateRange: IDateRange) => void;
  setLoading: (status: boolean) => void;
}

const DashboardFilter: React.FC<Props> = ({
  dateRange,
  setDateRange,
  setLoading,
}) => {
  const [form] = useForm();

  useMemo(() => {
    form.setFieldsValue({
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
    });
  }, [dateRange]);

  useEffect(() => {
    form.setFieldsValue({
      rangeDate: "toDay",
    });
  }, []);

  const onChangTypeDateFilter = async (event: TypeDateFilter) => {
    const range = getRangeDate(event);
    if (range) {
      form.setFieldValue("startDate", range[0]);
      form.setFieldValue("endDate", range[1]);
    }
  };

  const handleFinish = () => {
    form.validateFields().then((x) => {
      setDateRange({
        startDate: x.startDate,
        endDate: x.endDate,
      });
      setLoading(true);
    });
  };

  return (
    <>
      <Row gutter={[16, 16]} style={{ marginBottom: "24px" }}>
        <Col span={24}>
          <Title level={2} style={{ margin: 0 }}>
            Bill Summary Dashboard
          </Title>
        </Col>
      </Row>
      <Row className="mb-6" gutter={[16, 16]}>
        <Form form={form} onFinish={handleFinish} className="w-full">
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={24} md={12} lg={6} xl={6}>
              <Form.Item
                name={"rangeDate"}
                className="m-0"
                label={tr("ช่วงเวลา")}
                rules={[{ required: true, message: tr("เลือกค่า") }]}>
                <Select
                  onChange={onChangTypeDateFilter}
                  placeholder={tr("เลือกวันที่")}
                  options={optionsDateFilter}
                  className="w-full"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={24} md={12} lg={6} xl={6}>
              <Form.Item
                label={tr("วันที่เริ่ม")}
                name={"startDate"}
                className="m-0"
                rules={[{ required: true, message: tr("เลือกค่า") }]}>
                <DatePicker
                  className="w-full"
                  allowClear={false}
                  style={{ width: "100%" }}
                  size="middle"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={24} md={12} lg={6} xl={6}>
              <Form.Item
                label={tr("วันที่สิ้นสุด")}
                name={"endDate"}
                className="m-0"
                rules={[{ required: true, message: tr("เลือกค่า") }]}>
                <DatePicker
                  className="w-full"
                  allowClear={false}
                  style={{ width: "100%" }}
                  size="middle"
                />
              </Form.Item>
            </Col>

            <Col
              xs={24}
              sm={24}
              md={12}
              lg={6}
              xl={6}
              className="flex items-end">
              <Form.Item className="w-full">
                <Button type="primary" htmlType="submit" className="w-full">{tr("ค้นหา")}</Button>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Row>
    </>
  );
};

export default DashboardFilter;
