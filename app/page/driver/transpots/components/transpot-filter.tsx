import { ITypeCar } from "@/app/page/car-management/cars/common";
import {
  TdataTransport,
  TdataTransportCreateDto,
} from "@/app/page/frame/common";
import { Button, DatePicker, Form, FormInstance } from "antd";
import React from "react";

export interface props {
  formFilter: FormInstance;
  onFilter: (event: TdataTransportCreateDto) => void;
  carDetails: ITypeCar[];
  transportations: TdataTransport[];
}

export const TranspotsFilters: React.FC<props> = ({
  formFilter,
  onFilter,
  carDetails,
  transportations,
}): React.ReactElement => {
  return (
    <Form
      form={formFilter}
      onFinish={onFilter}
      layout="vertical"
      name="framForm"
    >
      <div className=" grid md:grid-cols-4   gap-2">
        {/* <div>
          <Form.Item<TdataTransportCreateDto>
            label={`รถยนต์`}
            name={`carName`}
            className="m-0"
          >
            <Select
              placeholder={`Please Select`}
              optionFilterProp="label"
              showSearch
              allowClear
              options={carDetails?.map((car, index) => ({
                key: index,
                value: car.carName,
                label: car.carName,
              }))}
            />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TdataTransportCreateDto>
            label={`ชื่อสายขนส่ง`}
            name={`tptlName`}
            className="m-0"
          >
            <Select
              placeholder={`Please Select`}
              optionFilterProp="label"
              showSearch
              allowClear
              options={transportations.map((transpot, index) => ({
                key: index,
                value: transpot.name,
                label: transpot.name,
              }))}
            />
          </Form.Item>
        </div> */}
        {/* <div>
          <Form.Item<TdataTransportCreateDto>
            label={`วันที่สร้าง`}
            name={`createdAt`}
            className="m-0"
            rules={[{ message: "กรุณากรอก", required: true }]}
          >
            <RangePicker format={"DD/MM/YYYY"} className=" w-full" />
          </Form.Item>
        </div> */}
        <div className=" grid grid-cols-2 gap-2">
          <Form.Item label="วันที่เริ่ม" name={"startDate"} className=" m-0">
            <DatePicker className="w-full" allowClear={false} />
          </Form.Item>
          <Form.Item label="วันที่สิ้นสุด" name={"endDate"} className=" m-0">
            <DatePicker className="w-full" allowClear={false} />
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
