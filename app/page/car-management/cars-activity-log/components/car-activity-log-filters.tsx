import { tr } from "@/app/lib/pif/i18n";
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
            <Form.Item name={`carId`} label={tr("รถยนต์")} required>
              <Select placeholder={tr("เลือก")} options={optionsCars} />
            </Form.Item>
          </Col>
          <Col span={6} md={6} sm={24}>
            <Form.Item name={`acId`} label={tr("ประเภทการจัดการ")} required>
              <Select placeholder={tr("เลือก")} options={optionsActivity} />
            </Form.Item>
          </Col>
          <Col span={6} md={6} sm={24}>
            <Form.Item name={`userId`} label={tr("ผู้ใช้")} required>
              <Select placeholder={tr("เลือก")} options={optionsUser} />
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
