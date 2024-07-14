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
import { TOrderDetailFormSearch, TOrderFormSearch } from "../../common";
import dayjs from "dayjs";
import { getRangeDate } from "@/utils";
import { optionsDateFilter } from "@/app/common";
const { RangePicker } = DatePicker;
type Props = {
  formFilter: FormInstance;
  onFilter: (event: TOrderDetailFormSearch) => void;
};

export const OrderDetailFilter: React.FC<Props> = ({
  formFilter,
  onFilter,
}) => {
  function changeRangeDate(value: string): void {
    const range = getRangeDate(value);
    formFilter.setFieldValue("createdAt", range);
  }

  return (
    <Form form={formFilter} onFinish={onFilter}>
      <div className=" grid grid-cols-1 md:grid-cols-4   gap-2">
        <div>
          <Form.Item<TOrderDetailFormSearch>
            label={`รหัสสินค้า`}
            name={`proNo`}
            className="m-0"
          >
            <Input />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TOrderDetailFormSearch>
            label={`ชื่อสินค้า`}
            name={`proName`}
            className="m-0"
          >
            <Input />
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
