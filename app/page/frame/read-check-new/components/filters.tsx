import { tr } from "@/app/lib/pif/i18n";
import { Button, DatePicker, Form, FormInstance, Select } from "antd";
import { Dayjs } from "dayjs";
import React from "react";
export interface props {
  onFilter: (value: { tptlName: string; startDate: Dayjs; endDate: Dayjs }) => void;
  formDetail: FormInstance;
  optionsTrasportion: any;
}

export const FiltersReadCheck: React.FC<props> = ({
  onFilter,
  formDetail,
  optionsTrasportion,
}) => {
  return (
    <Form
      form={formDetail}
      onFinish={onFilter}
      layout="vertical"
      name="framForm"
    >
      <div className=" grid md:grid-cols-4   gap-2">
        <div className=" grid grid-cols-2 gap-2">
          <Form.Item
            label={tr("วันที่เริ่ม")}
            name={"startDate"}
            className=" m-0"
            rules={[{ required: true, message: tr("กรุณาเลือก") }]}
          >
            <DatePicker className="w-full" allowClear />
          </Form.Item>
          <Form.Item
            label={tr("วันที่สิ้นสุด")}
            name={"endDate"}
            className=" m-0"
            rules={[{ required: true, message: tr("กรุณาเลือก") }]}
          >
            <DatePicker className="w-full" allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item label={tr("ชื่อสายขนส่ง")} name={`tptlName`} className="m-0">
            <Select
              placeholder={tr("เลือก")}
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
            {tr("ค้นหา")}
          </Button>
        </Form.Item>
      </div>
    </Form>
  );
};
