import {
  Button,
  Form,
  FormInstance,
  Input,
  Space,
  DatePicker,
  Select,
} from "antd";
import React from "react";
import { TdataTransport, TdataTransportCreateDto } from "../../common";
import { ITypeCar } from "@/app/page/car-management/cars/common";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TdataTransportCreateDto) => void;
  carDetails: ITypeCar[];
  transportations: TdataTransport[];
};

export const FrameDescriptionFilter: React.FC<Props> = ({
  formFilter,
  onFilter,
  carDetails,
  transportations,
}) => {
  const { RangePicker } = DatePicker;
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
        </div> */}
        <div>
          <Form.Item<TdataTransportCreateDto>
            label={`วันที่สร้าง`}
            name={`createdAt`}
            className="m-0"
          >
            <RangePicker format={"DD/MM/YYYY"} className=" w-full" />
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
        </div>
        <div></div>
      </div>
      <div className=" flex justify-end">
        <Form.Item className="m-0 pt-1">
          <Space>
            <Button type="primary" htmlType="submit">
              {`ค้นหา`}
            </Button>
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
