import { tr } from "@/app/lib/pif/i18n";
import { Button, DatePicker, Form, FormInstance, Input, Select } from "antd";
import React from "react";
import { optionsDateFilter, TypeDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";
import { TFilter } from "../common";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TFilter) => void;
};

export const ComponentFilter: React.FC<Props> = ({ formFilter, onFilter }) => {
  const onChangTypeDateFilter = async (event: TypeDateFilter) => {
    const range = getRangeDate(event);
    if (range) {
      formFilter.setFieldValue("startDate", range[0]);
      formFilter.setFieldValue("endDate", range[1]);
    }
  };
  return (
    <>
      <Form form={formFilter} onFinish={onFilter} layout="vertical">
        <div className=" grid md:grid-cols-4 gap-2">
          <div>
            <Form.Item
              name={"rangeDate"}
              className="m-0"
              label={tr("ช่วงเวลา")}
              rules={[{ required: true }]}
            >
              <Select
                onChange={onChangTypeDateFilter}
                placeholder={tr("เลือกวันที่")}
                allowClear
                options={optionsDateFilter}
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
          <div className=" grid grid-cols-2 gap-2">
            <Form.Item label={tr("สายขนส่ง")} name={"name"} className=" m-0">
              <Input />
            </Form.Item>
          </div>
        </div>
        <div className=" flex justify-end">
          <Form.Item className="m-0 pt-1">
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
          </Form.Item>
        </div>
      </Form>
    </>
  );
};
