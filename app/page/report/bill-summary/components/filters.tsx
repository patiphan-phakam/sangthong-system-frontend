import { optionsDateFilter } from "@/app/common";
import { getRangeDate } from "@/utils";
import { Button, DatePicker, Form, FormInstance, Select } from "antd";
import React from "react";

export interface props {
  formFilter: FormInstance;
  dropdownUser: any[];
  onFilter: any;
}

const FiltersReportBillSummary: React.FC<props> = ({
  formFilter,
  dropdownUser,
  onFilter,
}): React.ReactElement => {
  const { RangePicker } = DatePicker;

  const onChangTypeDateFilter = async (event: any) => {
    const range = getRangeDate(event);
    formFilter.setFieldValue("date", range);
  };
  return (
    <div>
      <Form form={formFilter} onFinish={onFilter} layout="vertical">
        <div className=" grid md:grid-cols-4 gap-2">
          <div>
            <Form.Item
              name={"rangeDate"}
              className="m-0"
              label="ช่วงเวลา"
              required
            >
              <Select
                onChange={onChangTypeDateFilter}
                placeholder="Choose Date"
                allowClear
                options={optionsDateFilter}
              />
            </Form.Item>
          </div>
          <div>
            <Form.Item name={`date`} className="m-0" label="วันที่" required>
              <RangePicker className="w-full" allowClear showTime />
            </Form.Item>
          </div>
          <div>
            <Form.Item
              name={`userId`}
              className="m-0"
              label="	ชื่อพนักงาน"
              required
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Please Select"
                allowClear
                options={dropdownUser.map((values: any) => {
                  return {
                    value: values.userId,
                    label: `${values.firstName} ${values.lastName} ( ${values.nickname} )`,
                  };
                })}
              />
            </Form.Item>
          </div>
        </div>
        <div className=" flex justify-end">
          <Form.Item className="m-0 pt-1">
            <Button type="primary" htmlType="submit">
              ค้นหา
            </Button>
          </Form.Item>
        </div>
      </Form>
    </div>
  );
};

export default FiltersReportBillSummary;
