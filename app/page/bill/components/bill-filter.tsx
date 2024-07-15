import {
  Button,
  DatePicker,
  DatePickerProps,
  Form,
  FormInstance,
  Input,
  Modal,
  Select,
  Space,
  TimePicker,
  TimePickerProps,
} from "antd";
import React, { useState } from "react";
import { TbillFilter, TdataBillCreateDto, TmanagementData } from "../common";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TbillFilter) => void;
};
const { RangePicker } = DatePicker;

export const BillFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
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
          <Form.Item<TbillFilter> name={`date`} className="m-0">
            <RangePicker className="w-full" allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter> name={`billId`} className="m-0">
            <Input placeholder="รหัสบิล" />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TbillFilter> name={`cusId`} className="m-0">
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
