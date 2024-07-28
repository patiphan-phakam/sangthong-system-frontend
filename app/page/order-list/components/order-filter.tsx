import {
  Button,
  DatePicker,
  Form,
  FormInstance,
  Input,
  Modal,
  Select,
  Space,
} from "antd";
import React from "react";
import { TOrderFormSearch } from "../common";
import dayjs from "dayjs";
import { getRangeDate } from "@/utils";
import { optionsDateFilter } from "@/app/common";
const { RangePicker } = DatePicker;
type Props = {
  formFilter: FormInstance;
  onFilter: (event: TOrderFormSearch) => void;
};

export const OrderFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  function changeRangeDate(value: string): void {
    const range = getRangeDate(value);
    formFilter.setFieldValue("createdAt", range);
  }

  return (
    <Form form={formFilter} onFinish={onFilter} layout="vertical">
      <div className=" grid grid-cols-1 md:grid-cols-4   gap-2">
        <div>
          <Form.Item<TOrderFormSearch>
            label={`รหัสคำสั่งซื้อ`}
            name={`orderId`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderFormSearch>
            label={`รหัสลูกค้า`}
            name={`cusNo`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderFormSearch>
            label={`ชื่อร้านค้า`}
            name={`storeName`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderFormSearch>
            label={`ชื่อลูกค้า`}
            name={`cusName`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item label={`ช่วงเวลา`} className="m-0">
            <Select
              onChange={changeRangeDate}
              options={optionsDateFilter}
              allowClear
            />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderFormSearch>
            label={`วันที่สั่งซื้อ`}
            name={`createdAt`}
            className="m-0"
          >
            <RangePicker
              format={"DD/MM/YYYY HH:mm"}
              showTime
              className=" w-full"
            />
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
