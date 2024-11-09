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

export const CarActivitytFilters: React.FC<props> = ({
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
          <Col span={6} md={6} sm={24}>
            <Form.Item name={`name`} label={`ชื่อการจัดการ :`} required>
              <Input />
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
