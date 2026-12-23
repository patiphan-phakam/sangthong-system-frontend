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
          <Col span={6} sm={24} md={6}>
            <Form.Item label={tr("ชื่อรถยนต์")} name={`carName`}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={6} sm={24} md={6}>
            <Form.Item label={tr("ยี่ห้อ")} name={`carBrand`}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={6} sm={24} md={6}>
            <Form.Item label={tr("รุ่นที่ผลิต")} name={`carModel`}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={6} sm={24} md={6}>
            <Form.Item label={tr("ป้ายทะเบียน")} name={`carRegistration`}>
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <div className="flex justify-end ">
          <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
        </div>
      </Form>
    </div>
  );
};
