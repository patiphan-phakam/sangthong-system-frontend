import { tr } from "@/app/lib/pif/i18n";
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

export interface props {
  formFilter: FormInstance;
  onSubmitFilters: (values: any) => void;
}

export const ProductTypeFilter: React.FC<props> = ({
  formFilter,
  onSubmitFilters,
}) => {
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
            <Form.Item label={tr("ชื่อ")} name={`name`}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={24} className="flex justify-end">
            <Form.Item>
              <Button type="primary" htmlType="submit">{`Submit`}</Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </div>
  );
};
