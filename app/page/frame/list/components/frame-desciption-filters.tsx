import { tr } from "@/app/lib/pif/i18n";
import { Button, Form, FormInstance, Space, DatePicker, Select } from "antd";
import React from "react";
import dayjs from "dayjs";
import { TdataTransport, TdataTransportCreateDto } from "../../common";
import { ITypeCar } from "@/app/page/car-management/cars/common";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TdataTransportCreateDto) => void;
  carDetails: ITypeCar[];
  transportations: TdataTransport[];
  selectedFrames: TdataTransport[];
  onManageFrameList: () => void;
};

export const FrameDescriptionFilter: React.FC<Props> = ({
  formFilter,
  onFilter,
  carDetails,
  transportations,
  selectedFrames,
  onManageFrameList,
}) => {
  return (
    <Form
      form={formFilter}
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
            initialValue={dayjs()}
            rules={[{ required: true, message: tr("กรุณาเลือก") }]}
          >
            <DatePicker className="w-full" allowClear />
          </Form.Item>
          <Form.Item
            label={tr("วันที่สิ้นสุด")}
            name={"endDate"}
            className=" m-0"
            initialValue={dayjs()}
            rules={[{ required: true, message: tr("กรุณาเลือก") }]}
          >
            <DatePicker className="w-full" allowClear />
          </Form.Item>
        </div>
        <div>
          <Form.Item<TdataTransportCreateDto>
            label={tr("ชื่อสายขนส่ง")}
            name={`tptlName`}
            className="m-0"
          >
            <Select
              placeholder={tr("เลือก")}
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
              {tr("ค้นหา")}
            </Button>
            <Button
              disabled={selectedFrames.length <= 0 ? true : false}
              onClick={onManageFrameList}
            >{tr("ยืนยัน")}</Button>
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
