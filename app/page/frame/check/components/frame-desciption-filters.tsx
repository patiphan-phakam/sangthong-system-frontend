import { tr } from "@/app/lib/pif/i18n";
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
import dayjs from "dayjs";
import { TdataTransport, TdataTransportCreateDto } from "../../common";
import { ITypeCar } from "@/app/page/car-management/cars/common";

type Props = {
  formFilter: FormInstance;
  onFilter: (event: TdataTransportCreateDto) => void;
  carDetails: ITypeCar[];
};

export const FrameDescriptionFilter: React.FC<Props> = ({
  formFilter,
  onFilter,
  carDetails,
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
            <Input />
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
          </Space>
        </Form.Item>
      </div>
    </Form>
  );
};
