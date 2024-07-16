import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Select,
  Space,
} from "antd";
import React from "react";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";
import { TbillDetailFilter } from "../../../common";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TbillDetailFilter) => void;
};
const { RangePicker } = DatePicker;

export const BillDetailFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  const onChangTypeDateFilter = async (event: TypeDateFilter) => {
    const range = getRangeDate(event);
    formFilter.setFieldValue("date", range);
  };

  return (
    <Form form={formFilter} onFinish={onFilter}>
      <div className=" grid md:grid-cols-4 gap-2">
        <div>
          <Form.Item className="m-0">
            <Select
              onChange={onChangTypeDateFilter}
              placeholder="Choose Date"
              allowClear
              options={optionsDateFilter}
            />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillDetailFilter> name={`date`} className="m-0">
            <RangePicker className="w-full" allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillDetailFilter> name={`billDetailId`} className="m-0">
            <Input placeholder="รหัสบิล" />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillDetailFilter> name={`proId`} className="m-0">
            <Input placeholder="รหัสลูกค้า" />
          </Form.Item>
        </div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Space>
            <Button type="primary" htmlType="submit">
              Submit
            </Button>
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
