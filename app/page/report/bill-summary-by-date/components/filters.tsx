import { tr } from "@/app/lib/pif/i18n";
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
  const onChangTypeDateFilter = async (event: any) => {
    const range = getRangeDate(event);
    if (range) {
      formFilter.setFieldValue("startDate", range[0]);
      formFilter.setFieldValue("endDate", range[1]);
    }
  };

  return (
    <div>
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
          <div>
            <Form.Item
              name={`userId`}
              className="m-0"
              label={tr("\tชื่อพนักงาน")}
              // rules={[{ required: true }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder={tr("เลือก")}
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
            <Button type="primary" htmlType="submit">{tr("ค้นหา")}</Button>
          </Form.Item>
        </div>
      </Form>
    </div>
  );
};

export default FiltersReportBillSummary;
