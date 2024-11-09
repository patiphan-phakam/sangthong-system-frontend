import {
  Button,
  Col,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Row,
  Select,
  Switch,
} from "antd";
import React from "react";
import { InForm } from "../common";

export interface props {
  formFilter: FormInstance;
  onSubmitFilters: (values: InForm) => void;
  optionsCars: { value: string; label: string }[];
  optionsActivity: { value: string; label: string }[];
  optionsUser: { value: string; label: string }[];
}

export const CarActivityLogFilters: React.FC<props> = ({
  formFilter,
  onSubmitFilters,
  optionsCars,
  optionsActivity,
  optionsUser,
}): React.ReactElement => {
  return (
    <div>
      <Form
        form={formFilter}
        name={`formfilter`}
        layout="vertical"
        autoComplete="off"
        onFinish={onSubmitFilters}
      >
        <Row gutter={[8, 0]}>
          <Col span={6} md={6} sm={24}>
            <Form.Item name={`carId`} label={`รถยนต์`} required>
              <Select placeholder={`Please Select`} options={optionsCars} />
            </Form.Item>
          </Col>
          <Col span={6} md={6} sm={24}>
            <Form.Item name={`acId`} label={`ประเภทการจัดการ`} required>
              <Select placeholder={`Please Select`} options={optionsActivity} />
            </Form.Item>
          </Col>
          <Col span={6} md={6} sm={24}>
            <Form.Item name={`userId`} label={`ผู้ใช้`} required>
              <Select placeholder={`Please Select`} options={optionsUser} />
            </Form.Item>
          </Col>

          <Col span={24} className="flex justify-end">
            <Form.Item>
              <Button type="primary" htmlType="submit">{`ค้นหา`}</Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </div>
  );
};
