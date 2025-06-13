import { Button, DatePicker, Form, FormInstance, Select, Space } from "antd";
import React from "react";
export interface props {
  onFilter: (value: { tptlName: string; createdAt: string }) => void;
  formDetail: FormInstance;
  optionsTrasportion: any;
}

export const FiltersReadCheck: React.FC<props> = ({
  onFilter,
  formDetail,
  optionsTrasportion,
}) => {
  const { RangePicker } = DatePicker;
  return (
    <Form
      form={formDetail}
      onFinish={onFilter}
      layout="vertical"
      name="framForm"
    >
      <div className=" grid md:grid-cols-4   gap-2">
        <div>
          <Form.Item
            label={`วันที่สร้าง`}
            name={`createdAt`}
            className="m-0"
            required
          >
            <RangePicker format={"DD/MM/YYYY"} className=" w-full" />
          </Form.Item>
        </div>
        <div>
          <Form.Item
            label={`ชื่อสายขนส่ง`}
            name={`tptlName`}
            className="m-0"
            required
          >
            <Select
              placeholder={`Please Select`}
              optionFilterProp="label"
              showSearch
              allowClear
              options={optionsTrasportion.map(
                (transpot: any, index: number) => ({
                  key: index,
                  value: transpot.label,
                  label: transpot.label,
                })
              )}
            />
          </Form.Item>
        </div>
        <div></div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Button type="primary" htmlType="submit">
            {`ค้นหา`}
          </Button>
        </Form.Item>
      </div>
    </Form>
  );
};
