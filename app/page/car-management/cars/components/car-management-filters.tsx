import {
  Button,
  Col,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Row,
  Switch,
} from "antd";
import React from "react";
import { InForm } from "../common";

export interface props {
  formFilter: FormInstance;
  onSubmitFilters: (values: InForm) => void;
}

export const CarManagementFilters: React.FC<props> = ({
  formFilter,
  onSubmitFilters,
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
          <Col span={6}>
            <Form.Item label={`ชื่อรถยนต์`} name={`carName`}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item label={`ยี่ห้อ`} name={`carBrand`}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item label={`รุ่นที่ผลิต`} name={`carModel`}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item label={`ป้ายทะเบียน`} name={`carRegistration`}>
              <Input />
            </Form.Item>
          </Col>
          {/* <Col span={6}>
            <Form.Item label={`Create Date`} name={`createAt`}>
              <DatePicker className="w-full" />
            </Form.Item>
          </Col> */}
          <Col span={24} className="flex justify-start">
            <Form.Item>
              <Button type="primary" htmlType="submit">{`Confirm`}</Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </div>
  );
};
