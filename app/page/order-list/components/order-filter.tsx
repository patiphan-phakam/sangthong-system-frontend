import { tr } from "@/app/lib/pif/i18n";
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
import { TOrderFormSearch } from "../common";
import { getRangeDate } from "@/utils";
import { optionsDateFilter } from "@/app/common";
type Props = {
  formFilter: FormInstance;
  onFilter: (event: TOrderFormSearch) => void;
};

export const OrderFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  function changeRangeDate(value: string): void {
    const range = getRangeDate(value);
    if (range) {
      formFilter.setFieldValue("startDate", range[0]);
      formFilter.setFieldValue("endDate", range[1]);
    }
  }

  return (
    <Form form={formFilter} onFinish={onFilter} layout="vertical">
      <div className=" grid grid-cols-1 md:grid-cols-4   gap-2">
        <div>
          <Form.Item<TOrderFormSearch>
            label={tr("รหัสคำสั่งซื้อ")}
            name={`orderId`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderFormSearch>
            label={tr("รหัสลูกค้า")}
            name={`cusNo`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderFormSearch>
            label={tr("ชื่อร้านค้า")}
            name={`storeName`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderFormSearch>
            label={tr("ชื่อลูกค้า")}
            name={`cusName`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item label={tr("ช่วงเวลา")} className="m-0">
            <Select
              onChange={changeRangeDate}
              options={optionsDateFilter}
              allowClear
            />
          </Form.Item>
        </div>
        <div className=" grid grid-cols-2 gap-2">
          <Form.Item label={tr("วันที่เริ่ม")} name={"startDate"} className=" m-0">
            <DatePicker className="w-full" allowClear />
          </Form.Item>
          <Form.Item label={tr("วันที่สิ้นสุด")} name={"endDate"} className=" m-0">
            <DatePicker className="w-full" allowClear />
          </Form.Item>
        </div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Space>
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
